import contextlib
import copy
import datetime as dt
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('blue_door_launcher', Path(__file__).with_name('run-blue-door.py'))
launcher = importlib.util.module_from_spec(spec); spec.loader.exec_module(launcher)


class Reply:
    status = 200
    def __enter__(self): return self
    def __exit__(self, *_args): pass


class BlueDoorTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='days-retold-blue-door-fixture-'); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.root.chmod(0o700)
        self.jar = self.root / 'fixture.jar'; self.jar.write_bytes(b'fictional-app')
        self.sha = hashlib.sha256(self.jar.read_bytes()).hexdigest()
        for field, value in [('PRIVATE', self.root), ('ARTIFACT_SHA256', self.sha)]:
            p = patch.object(launcher, field, value); p.start(); self.addCleanup(p.stop)
        self.anchor_path = self.root / 'anchor'
        self.config = {'approved': True, 'pricesConfirmed': True, 'baseline': copy.deepcopy(launcher.BASELINE),
                       'services': ['STORY'], 'operationLimit': 4, 'additionalLimitSubunits': 1000000,
                       'port': 8088, 'origin': 'http://127.0.0.1:8088', 'stageReservationBounds': list(launcher.BOUNDS),
                       'rates': copy.deepcopy(launcher.RATES), 'manifestSha256': launcher.INPUTS_SHA256,
                       'artifactSha256': self.sha, 'scopeId': '00000000-0000-0000-0000-000000000002',
                       'ledgerId': '00000000-0000-0000-0000-000000000001', 'java': str(self.root / 'fictional-java'),
                       'jar': str(self.jar), 'anchor': str(self.anchor_path), 'databaseBase': str(self.root / 'absent-ledger'),
                       'ledgerClasspath': 'fictional-classpath', 'ledgerCheckSource': str(self.root / 'fictional-check.java')}
        self.write_setup(); self.write('operator.properties', 'fictional operator hash fixture')
        self.set_anchor(copy.deepcopy(launcher.BASELINE))
        self.children = []; self.grants = []; self.environments = []; self.polls = 0
        self.amounts = [139520, 150000, 160000, 113800]

    def write(self, name, value):
        p = self.root / name; p.write_text(value); p.chmod(0o600)

    def write_setup(self): self.write('setup.json', json.dumps(self.config))

    def set_anchor(self, state):
        rows = ['days-retold-budget-v1', self.config['ledgerId'], str(state['sequence']), str(state['reserved']),
                '0', '0', str(state['operations']), str(state['stopped']).lower(), state['reason']]
        self.write('anchor', '\n'.join(rows) + '\n')

    def process(self, command, **_kwargs):
        if command[0] == '/usr/sbin/lsof':
            active = [str(c.pid) for c in self.children if c.poll() is None]
            return SimpleNamespace(returncode=0 if active else 1, stdout='\n'.join(active), stderr='')
        return SimpleNamespace(returncode=0, stdout='LEDGER_READY_EXPECTED_BASELINE', stderr='')

    def start(self, command, **kwargs):
        number = len(self.children) + 1
        grant = launcher.stage_path(number) / 'live-session.json'
        self.grants.append(json.loads(grant.read_text())); self.environments.append(dict(kwargs['env']))
        self.assertEqual(str(self.root / 'app.jar'), command[2])
        self.assertIn('--server.port=8088', command); self.assertIn('--server.address=127.0.0.1', command)
        kwargs['stdout'].write('Live processing admission: LIVE_SESSION_READY\n'); kwargs['stdout'].flush()
        owner = self
        class Child:
            pid = 50000 + number
            code = None
            def poll(self): return self.code
            def terminate(self):
                progress = json.loads((owner.root / 'progress.json').read_text())
                owner.assertIn(progress['state'], ['reviewed', 'stopped'])
                self.code = 0
            def wait(self, timeout=None): return self.code
            def kill(self): self.code = -9
        child = Child(); self.children.append(child); return child

    def pump(self, _delay):
        self.polls += 1; self.assertLess(self.polls, 80, 'Fixture loop did not finish')
        p = json.loads((self.root / 'progress.json').read_text()); n = p['stage']; start = p['stageStart']
        if p['state'] == 'waiting':
            self.set_anchor({**start, 'sequence': start['sequence'] + 1, 'operations': start['operations'] + 1,
                             'reserved': start['reserved'] + self.amounts[n-1]})
        elif p['state'] == 'in_flight':
            self.set_anchor({**p['latest'], 'sequence': start['sequence'] + 2})
        elif p['state'] == 'awaiting_review':
            launcher.record_review(n, 'pass')

    @contextlib.contextmanager
    def fixture_run(self, pump=None):
        with contextlib.redirect_stdout(io.StringIO()) as output, patch.object(launcher.subprocess, 'run', side_effect=self.process), patch.object(launcher.subprocess, 'Popen', side_effect=self.start), patch.object(launcher.urllib.request, 'urlopen', return_value=Reply()) as http, patch.object(launcher.time, 'sleep', side_effect=pump or self.pump), patch.object(launcher.getpass, 'getpass', return_value='fictional-new-key') as key, patch.object(launcher.sys.stdin, 'isatty', return_value=True), patch.object(launcher.sys.stdout, 'isatty', return_value=True), patch.object(launcher.os, 'environ', {'SARVAM_API_KEY': 'fictional-inherited-key', 'TWISTED_DIARY_LIVE_SESSION': 'fictional-old-grant'}):
            yield key, http, output

    def test_public_plan_check_reads_no_private_budget_key_or_process(self):
        with patch.object(launcher, 'anchor') as budget, patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.getpass, 'getpass') as key:
            launcher.check_plan(); budget.assert_not_called(); process.assert_not_called(); key.assert_not_called()

    def test_unapproved_default_launch_refuses_before_any_key_marker_process_or_http(self):
        self.config['approved'] = False; self.config['pricesConfirmed'] = False; self.write_setup()
        with patch.object(launcher.sys, 'argv', ['run-blue-door.py']), patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.subprocess, 'Popen') as start, patch.object(launcher.getpass, 'getpass') as key, patch.object(launcher.urllib.request, 'urlopen') as http, contextlib.redirect_stderr(io.StringIO()) as error:
            with self.assertRaises(SystemExit): launcher.main()
            self.assertIn('LIVE_APPROVAL_REQUIRED', error.getvalue())
            for method in [process, start, key, http]: method.assert_not_called()
        self.assertFalse((self.root / 'started.json').exists()); self.assertFalse(list(self.root.glob('stage-*')))

    def test_newer_real_shaped_baseline_is_rejected_before_opening_h2_and_never_reset(self):
        self.set_anchor({**launcher.BASELINE, 'sequence': launcher.BASELINE['sequence']+2,
                         'operations': launcher.BASELINE['operations']+1, 'reserved': launcher.BASELINE['reserved']+114700})
        before = self.anchor_path.read_bytes()
        with patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launcher.Failure, 'BASELINE_CHANGED'): launcher.load_setup()
            process.assert_not_called(); key.assert_not_called()
        self.assertEqual(before, self.anchor_path.read_bytes())

    def test_modified_scope_cap_rates_origin_manifest_and_baseline_cannot_reach_process(self):
        mutations = [('operationLimit', 5), ('operationLimit', True), ('additionalLimitSubunits', 2000000),
                     ('services', ['STORY', 'TRANSLATION']), ('port', 8087), ('origin', 'https://example.invalid'),
                     ('stageReservationBounds', [500000]*4), ('manifestSha256', 'another-fixture'),
                     ('baseline', {'sequence':14, 'reserved':9122580, 'operations':6, 'stopped':False, 'reason':'NONE'}),
                     ('baseline', {**launcher.BASELINE, 'reserved': 0}), ('baseline', {**launcher.BASELINE, 'stopped': 0})]
        for field, value in mutations:
            old = self.config[field]; self.config[field] = value; self.write_setup()
            with self.subTest(field=field), patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaises(launcher.Failure): launcher.load_setup()
                process.assert_not_called()
            self.config[field] = old
        for rate in ['storyInput', 'storyOutput']:
            self.config['rates'][rate]['numeratorSubunits'] += 1; self.write_setup()
            with patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaises(launcher.Failure): launcher.load_setup()
                process.assert_not_called()
            self.config['rates'] = copy.deepcopy(launcher.RATES)

    def test_unsafe_permissions_symlinks_and_changed_artifact_are_rejected(self):
        for name in ['setup.json', 'operator.properties']:
            p = self.root / name; p.chmod(0o644)
            with patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaises(launcher.Failure): launcher.load_setup()
                process.assert_not_called()
            p.chmod(0o600)
        self.jar.write_bytes(b'changed fictional jar')
        with patch.object(launcher.subprocess, 'run') as process:
            with self.assertRaisesRegex(launcher.Failure, 'ARTIFACT_CHANGED'): launcher.load_setup()
            process.assert_not_called()
        self.jar.write_bytes(b'fictional-app')
        operator = self.root / 'operator.properties'; operator.rename(self.root / 'fixture-operator'); operator.symlink_to(self.root / 'fixture-operator')
        with self.assertRaises(launcher.Failure): launcher.load_setup()

    def test_four_fake_children_complete_with_one_shared_ceiling_and_explicit_reviews(self):
        with self.fixture_run() as (key, _http, output):
            launcher.run(self.config); key.assert_called_once()
            self.assertIn('FOUR_STAGES_COMPLETE', output.getvalue()); self.assertNotIn('fictional-new-key', output.getvalue())
        p = launcher.read_progress(); self.assertEqual(('complete', 4), (p['state'], p['completedStages']))
        self.assertEqual((launcher.BASELINE['sequence']+8, launcher.BASELINE['operations']+4, launcher.BASELINE['reserved']+sum(self.amounts)),
                         (p['latest']['sequence'], p['latest']['operations'], p['latest']['reserved']))
        self.assertEqual(4, len(self.children)); self.assertTrue(all(c.code == 0 for c in self.children))
        self.assertEqual(1, len({g['expiresAt'] for g in self.grants}))
        for n, grant in enumerate(self.grants, 1):
            self.assertEqual(1, grant['operationLimit']); self.assertEqual(['STORY'], grant['services'])
            self.assertEqual(launcher.BASELINE['operations']+n-1, grant['baselineOperationCount'])
            self.assertLessEqual(grant['baselineReservedSubunits']+grant['sessionLimitSubunits'], launcher.BASELINE['reserved']+launcher.LIMIT)
            self.assertEqual(launcher.BOUNDS[n-1], grant['sessionLimitSubunits'])
            directory = launcher.stage_path(n)
            self.assertFalse((directory / 'live-session.json').exists())
            for name in ['closed-session.json', 'attempted.json', 'review.json']: self.assertTrue((directory / name).is_file())
        for env in self.environments:
            self.assertEqual('fictional-new-key', env['SARVAM_API_KEY']); self.assertNotIn('TWISTED_DIARY_LIVE_SESSION', env)
        for path in self.root.rglob('*'):
            if path.is_file():
                self.assertNotIn(b'fictional-new-key', path.read_bytes())
                if path != self.jar: self.assertEqual(0, path.stat().st_mode & 0o077)

    def test_grant_and_child_helpers_independently_refuse_unapproved_setup(self):
        self.config['approved'] = False
        with self.assertRaisesRegex(launcher.Failure, 'LIVE_APPROVAL_REQUIRED'):
            launcher.stage_session(self.config, {})
        with patch.object(launcher.subprocess, 'Popen') as start:
            with self.assertRaisesRegex(launcher.Failure, 'LIVE_APPROVAL_REQUIRED'):
                launcher.start_child(self.config, 1, 'fictional-key', self.root / 'absent-grant', None)
            start.assert_not_called()

    def test_public_jar_replaced_after_first_review_blocks_second_grant(self):
        def replace(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            self.pump(delay)
            if p['stage'] == 1 and p['state'] == 'awaiting_review':
                self.jar.write_bytes(b'concurrent fictional replacement')
        with self.fixture_run(replace), self.assertRaisesRegex(launcher.Failure, 'ARTIFACT_CHANGED'):
            launcher.run(self.config)
        self.assertEqual(1, len(self.children)); self.assertFalse(launcher.stage_path(2).exists())
        self.assertEqual(launcher.BASELINE['reserved']+self.amounts[0], launcher.anchor(self.config)['reserved'])
        self.assertEqual(b'fictional-app', (self.root / 'app.jar').read_bytes())

    def test_operator_permissions_changed_after_first_review_blocks_second_grant(self):
        def change(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            self.pump(delay)
            if p['stage'] == 1 and p['state'] == 'awaiting_review':
                (self.root / 'operator.properties').chmod(0o644)
        with self.fixture_run(change), self.assertRaisesRegex(launcher.Failure, 'PRIVATE_FILE_REQUIRED'):
            launcher.run(self.config)
        self.assertEqual(1, len(self.children)); self.assertFalse(launcher.stage_path(2).exists())
        self.assertEqual(launcher.BASELINE['reserved']+self.amounts[0], launcher.anchor(self.config)['reserved'])

    def test_orphan_stage_stop_or_pinned_jar_is_rejected_before_key_and_preserved(self):
        for name in ['stage-1', 'stage-4', 'stop.json', 'app.jar']:
            path = self.root / name
            if name.startswith('stage'): path.mkdir(mode=0o700)
            else: self.write(name, 'fictional orphan metadata')
            with self.subTest(name=name), patch.object(launcher.getpass, 'getpass') as key, patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaisesRegex(launcher.Failure, 'NO_RESTART'): launcher.load_setup()
                key.assert_not_called(); process.assert_not_called(); self.assertTrue(path.exists())
            if path.is_dir(): path.rmdir()
            else: path.unlink()

    def test_foreign_port_owner_after_child_start_is_rejected_and_revoked(self):
        def foreign(command, **kwargs):
            if command[0] == '/usr/sbin/lsof' and self.children:
                return SimpleNamespace(returncode=0, stdout='99999', stderr='')
            return self.process(command, **kwargs)
        with self.fixture_run(), patch.object(launcher.subprocess, 'run', side_effect=foreign), self.assertRaisesRegex(launcher.Failure, 'PORT_OWNER_MISMATCH'):
            launcher.run(self.config)
        self.assertEqual(1, len(self.children)); self.assertEqual(0, self.children[0].code)
        self.assertTrue((launcher.stage_path(1) / 'closed-session.json').exists())
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config))

    def test_polling_can_skip_the_reservation_snapshot(self):
        def skipped(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            if p['state'] == 'waiting':
                start = p['stageStart']; n = p['stage']
                self.set_anchor({**start, 'sequence': start['sequence']+2, 'operations': start['operations']+1, 'reserved': start['reserved']+self.amounts[n-1]})
            else: self.pump(delay)
        with self.fixture_run(skipped): launcher.run(self.config)
        self.assertEqual('complete', launcher.read_progress()['state'])

    def test_fourth_child_is_not_terminated_until_completion_and_review(self):
        waits = []
        def delayed(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            if p['stage'] == 4 and p['state'] in ['in_flight', 'awaiting_review']:
                self.assertIsNone(self.children[3].poll()); waits.append(p['state'])
                if waits.count('awaiting_review') < 3 and p['state'] == 'awaiting_review': return
            self.pump(delay)
        with self.fixture_run(delayed): launcher.run(self.config)
        self.assertIn('in_flight', waits); self.assertGreaterEqual(waits.count('awaiting_review'), 3)

    def test_uncertain_failure_keeps_hold_closes_grant_and_starts_no_next_stage(self):
        def failed(_delay):
            self.set_anchor({**launcher.BASELINE, 'sequence': launcher.BASELINE['sequence']+2,
                             'operations': launcher.BASELINE['operations']+1, 'reserved': launcher.BASELINE['reserved']+self.amounts[0],
                             'stopped': True, 'reason': 'UNCERTAIN_DEBIT'})
        with self.fixture_run(failed), self.assertRaisesRegex(launcher.Failure, 'LEDGER_STOPPED'): launcher.run(self.config)
        self.assertEqual(1, len(self.children)); self.assertEqual(launcher.BASELINE['reserved']+self.amounts[0], launcher.anchor(self.config)['reserved'])
        self.assertTrue((launcher.stage_path(1) / 'closed-session.json').exists()); self.assertEqual('stopped', launcher.read_progress()['state'])

    def test_counter_jump_stops_without_rewriting_budget(self):
        def jumped(_delay): self.set_anchor({**launcher.BASELINE, 'sequence': launcher.BASELINE['sequence']+4,
                                           'operations': launcher.BASELINE['operations']+2, 'reserved': launcher.BASELINE['reserved']+279040})
        with self.fixture_run(jumped), self.assertRaisesRegex(launcher.Failure, 'UNEXPECTED_PROGRESS'): launcher.run(self.config)
        self.assertEqual(launcher.BASELINE['reserved']+279040, launcher.anchor(self.config)['reserved']); self.assertEqual(1, len(self.children))

    def test_global_overrun_stops_without_rewriting_budget(self):
        overrun = launcher.BASELINE['reserved']+launcher.LIMIT+1
        def jumped(_delay): self.set_anchor({**launcher.BASELINE, 'sequence': launcher.BASELINE['sequence']+1,
                                           'operations': launcher.BASELINE['operations']+1, 'reserved': overrun})
        with self.fixture_run(jumped), self.assertRaisesRegex(launcher.Failure, 'OVERALL_CAP_EXCEEDED'): launcher.run(self.config)
        self.assertEqual(overrun, launcher.anchor(self.config)['reserved']); self.assertEqual(1, len(self.children))

    def test_operator_rejects_wrong_result_without_a_paid_retry(self):
        def reject(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            if p['state'] == 'awaiting_review': launcher.record_review(p['stage'], 'stop')
            else: self.pump(delay)
        with self.fixture_run(reject), self.assertRaisesRegex(launcher.Failure, 'OPERATOR_REJECTED'): launcher.run(self.config)
        self.assertEqual(1, len(self.children)); self.assertEqual('stopped', launcher.read_progress()['state'])

    def test_restart_after_partial_or_complete_run_cannot_prompt_or_replenish(self):
        launcher.write_json(self.root / 'started.json', {'fictional': True}, exclusive=True)
        before = self.anchor_path.read_bytes()
        with patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launcher.Failure, 'NO_RESTART'): launcher.load_setup(require_approval=True)
            process.assert_not_called(); key.assert_not_called()
        self.assertEqual(before, self.anchor_path.read_bytes()); self.assertFalse(launcher.stage_path(5).exists())

    def test_setup_change_during_key_entry_blocks_before_grant_or_start_marker(self):
        def changed(_prompt):
            self.config['operationLimit'] = 5; self.write_setup(); return 'fictional-new-key'
        with self.fixture_run(), patch.object(launcher.getpass, 'getpass', side_effect=changed), self.assertRaises(launcher.Failure): launcher.run(copy.deepcopy(self.config))
        self.assertFalse((self.root / 'started.json').exists()); self.assertFalse(self.children)

    def test_port_race_after_grant_is_revoked_without_starting_any_child(self):
        calls = 0
        def port(command, **kwargs):
            nonlocal calls
            if command[0] == '/usr/sbin/lsof':
                calls += 1
                if calls == 4: return SimpleNamespace(returncode=0, stdout='99999', stderr='')
            return self.process(command, **kwargs)
        with self.fixture_run(), patch.object(launcher.subprocess, 'run', side_effect=port), self.assertRaisesRegex(launcher.Failure, 'PORT_NOT_FREE'): launcher.run(self.config)
        self.assertFalse(self.children); self.assertTrue((launcher.stage_path(1) / 'closed-session.json').exists())
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config))

    def test_orphan_stop_revokes_active_grant_without_signalling_any_pid(self):
        launcher.write_json(self.root / 'started.json', {'fixture': True}, exclusive=True)
        directory = launcher.stage_path(1); directory.mkdir(mode=0o700)
        launcher.write_json(directory / 'live-session.json', {'approvedFixture': True}, exclusive=True)
        before = self.anchor_path.read_bytes()
        with patch.object(launcher.subprocess, 'Popen') as start:
            launcher.request_stop(); start.assert_not_called()
        self.assertTrue((directory / 'closed-session.json').is_file()); self.assertTrue((self.root / 'stop.json').is_file())
        self.assertEqual(before, self.anchor_path.read_bytes())

    def test_stop_flag_precedes_unsafe_old_stage_and_other_grants_still_close(self):
        launcher.write_json(self.root / 'started.json', {'fixture': True}, exclusive=True)
        old = launcher.stage_path(1); old.mkdir(mode=0o755); old.chmod(0o755)
        active = launcher.stage_path(2); active.mkdir(mode=0o700)
        launcher.write_json(active / 'live-session.json', {'fictional': True}, exclusive=True)
        with self.assertRaisesRegex(launcher.Failure, 'STOP_REVIEW_UNSAFE_METADATA'): launcher.request_stop()
        self.assertTrue((self.root / 'stop.json').exists())
        self.assertTrue((active / 'closed-session.json').exists()); self.assertEqual(0o755, old.stat().st_mode & 0o777)
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config))

    def test_failed_stop_flag_write_still_attempts_grant_revocation(self):
        launcher.write_json(self.root / 'started.json', {'fixture': True}, exclusive=True)
        active = launcher.stage_path(1); active.mkdir(mode=0o700)
        launcher.write_json(active / 'live-session.json', {'fictional': True}, exclusive=True)
        with patch.object(launcher, 'write_json', side_effect=OSError('fictional disk failure')):
            with self.assertRaisesRegex(launcher.Failure, 'STOP_REVIEW_UNSAFE_METADATA'): launcher.request_stop()
        self.assertTrue((active / 'closed-session.json').exists())
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config))

    def test_stage_ceiling_is_clipped_to_global_remaining_and_expiry_never_rolls(self):
        expiry = (dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=30)).isoformat()
        p = {'expiresAt': expiry, 'stage': 2, 'stageStart': {**launcher.BASELINE, 'reserved': launcher.BASELINE['reserved']+launcher.LIMIT-100}, 'overallCeiling': launcher.BASELINE['reserved']+launcher.LIMIT}
        grant = launcher.stage_session(self.config, p)
        self.assertEqual(100, grant['sessionLimitSubunits']); self.assertEqual(expiry, grant['expiresAt'])
        p['expiresAt'] = (dt.datetime.now(dt.timezone.utc)-dt.timedelta(seconds=1)).isoformat()
        with self.assertRaisesRegex(launcher.Failure, 'EXPIRED'): launcher.stage_session(self.config, p)

    def test_atomic_write_failure_keeps_prior_progress_and_removes_temporary_file(self):
        path = self.root / 'sample.json'; launcher.write_json(path, {'revision': 1})
        with patch.object(launcher.os, 'replace', side_effect=OSError('fictional disk failure')), self.assertRaises(OSError): launcher.write_json(path, {'revision': 2})
        self.assertEqual({'revision': 1}, json.loads(path.read_text())); self.assertFalse(list(self.root.glob('*.tmp')))

    def test_duplicate_json_and_wrong_review_stage_are_rejected(self):
        self.write('duplicate.json', '{"cap":1,"cap":2}')
        with self.assertRaisesRegex(launcher.Failure, 'DUPLICATE'): launcher.read_json(self.root / 'duplicate.json')
        with self.assertRaisesRegex(launcher.Failure, 'REVIEW_INVALID'): launcher.record_review(1, 'unknown')

    def test_early_wrong_and_repeated_reviews_do_not_advance_any_stage(self):
        checked = set()
        def review_checks(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            if p['stage'] == 1 and p['state'] == 'waiting' and 'early' not in checked:
                with self.assertRaisesRegex(launcher.Failure, 'REVIEW_NOT_READY'): launcher.record_review(1, 'pass')
                checked.add('early')
            if p['stage'] == 1 and p['state'] == 'awaiting_review':
                with self.assertRaisesRegex(launcher.Failure, 'REVIEW_NOT_READY'): launcher.record_review(2, 'pass')
                launcher.record_review(1, 'pass')
                with self.assertRaises(FileExistsError): launcher.record_review(1, 'pass')
                checked.add('repeated'); return
            self.pump(delay)
        with self.fixture_run(review_checks): launcher.run(self.config)
        self.assertEqual({'early', 'repeated'}, checked)

    def test_interruption_in_flight_closes_grant_and_keeps_the_reserved_amount(self):
        def interrupt(delay):
            p = json.loads((self.root / 'progress.json').read_text())
            if p['state'] == 'in_flight': raise KeyboardInterrupt
            self.pump(delay)
        with self.fixture_run(interrupt), self.assertRaises(KeyboardInterrupt): launcher.run(self.config)
        self.assertEqual(launcher.BASELINE['reserved']+self.amounts[0], launcher.anchor(self.config)['reserved']); self.assertEqual(1, len(self.children))
        self.assertEqual('stopped', launcher.read_progress()['state']); self.assertFalse((launcher.stage_path(1) / 'live-session.json').exists())

    def test_startup_failure_closes_unused_grant_and_never_restarts(self):
        def failed_start(command, **kwargs):
            child = self.start(command, **kwargs); child.code = 1; return child
        with self.fixture_run(), patch.object(launcher.subprocess, 'Popen', side_effect=failed_start), self.assertRaisesRegex(launcher.Failure, 'SERVER_START_FAILED'): launcher.run(self.config)
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config)); self.assertEqual(1, len(self.children))
        self.assertTrue((launcher.stage_path(1) / 'closed-session.json').exists()); self.assertFalse((launcher.stage_path(1) / 'attempted.json').exists())
        with self.assertRaisesRegex(launcher.Failure, 'NO_RESTART'): launcher.load_setup()

    def test_changed_durable_progress_stops_before_another_request(self):
        def corrupt(_delay):
            p = json.loads((self.root / 'progress.json').read_text()); p['overallCeiling'] += 1000000
            launcher.write_json(self.root / 'progress.json', p)
        with self.fixture_run(corrupt), self.assertRaisesRegex(launcher.Failure, 'PROGRESS_CHANGED'): launcher.run(self.config)
        self.assertEqual(launcher.BASELINE, launcher.anchor(self.config)); self.assertEqual(1, len(self.children))
        self.assertEqual('stopped', launcher.read_progress()['state'])

    def test_fifth_stage_is_not_an_available_command(self):
        with patch.object(launcher.sys, 'argv', ['run-blue-door.py', '--review-stage', '5', '--decision', 'pass']), patch.object(launcher.getpass, 'getpass') as key, contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit): launcher.main()
            key.assert_not_called()

    def test_status_reports_newer_actual_budget_without_rebasing_or_processes(self):
        self.config['approved'] = False; self.config['pricesConfirmed'] = False; self.write_setup()
        newer = {**launcher.BASELINE, 'sequence': launcher.BASELINE['sequence']+2,
                 'operations': launcher.BASELINE['operations']+1, 'reserved': launcher.BASELINE['reserved']+114700}
        self.set_anchor(newer); before = self.anchor_path.read_bytes()
        with patch.object(launcher.sys, 'argv', ['run-blue-door.py', '--status']), patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.getpass, 'getpass') as key, contextlib.redirect_stdout(io.StringIO()) as out:
            launcher.main(); result = json.loads(out.getvalue()); self.assertFalse(result['liveApproved']); self.assertFalse(result['preparedBaselineMatches'])
            self.assertEqual(newer['reserved'], result['currentAnchor']['reserved']); process.assert_not_called(); key.assert_not_called()
        self.assertEqual(before, self.anchor_path.read_bytes())


if __name__ == '__main__': unittest.main()
