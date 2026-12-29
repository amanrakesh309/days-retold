import contextlib
import copy
import datetime as dt
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import Mock, patch

spec = importlib.util.spec_from_file_location('journal_flow_live', Path(__file__).with_name('run-journal-flow.py'))
launch = importlib.util.module_from_spec(spec); spec.loader.exec_module(launch)


class DaysRetoldLiveTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.root.chmod(0o700)
        self.private = self.root / 'runtime/journal-flow-live'
        for directory in [self.private, self.private / 'home', self.private / 'tmp', self.private / 'ledger',
                          self.root / 'runtime/p7-spending', self.root / 'runtime/p7-anchor']:
            directory.mkdir(parents=True, exist_ok=True, mode=0o700); directory.chmod(0o700)
        self.anchor = self.root / 'runtime/p7-anchor/state'
        self.database = self.root / 'runtime/p7-spending/spending.mv.db'
        self.write(self.anchor, 'days-retold-budget-v1\n' + launch.LEDGER_ID + '\n63\n18736661\n0\n0\n29\nfalse\nNONE\n')
        self.parent = self.root / 'old-live'; self.parent.mkdir(mode=0o700)
        self.write(self.parent / 'closed-session.json', 'fictional closed parent grant')
        self.write(self.database, 'fictional H2 bytes; subprocess is stubbed')
        self.write(self.private / 'app.jar', 'fictional app artifact')
        self.write(self.private / 'operator.properties', 'fictional hash only')
        self.write(self.private / 'ledger/CheckRetainedBudget.java', 'fictional check helper')
        self.closed = self.root / 'closed-session.json'; self.write(self.closed, 'fictional already closed scope')
        self.config = {'approved': True, 'pricesConfirmed': True, 'baseline': copy.deepcopy(launch.BASELINE),
                       'additionalLimitSubunits': launch.LIMIT, 'operationLimit': launch.OPERATIONS,
                       'services': launch.SERVICES, 'rates': launch.RATES, 'narration': launch.NARRATION,
                       'port': launch.PORT, 'origin': launch.ORIGIN, 'ledgerId': launch.LEDGER_ID,
                       'artifactSha256': launch.digest(self.private / 'app.jar'), 'databaseBase': str(self.database)[:-6],
                       'anchor': str(self.anchor), 'jar': str(self.private / 'app.jar'),
                       'operatorProperties': str(self.private / 'operator.properties'),
                       'ledgerCheckSource': str(self.private / 'ledger/CheckRetainedBudget.java'),
                       'ledgerClasspath': str(self.private / 'ledger/classes') + ':' + str(self.private / 'ledger/h2.jar'),
                       'java': '/fixture/java', 'sessionId': '53175b7e-aa62-45bf-9b8e-d1b5277c984b', 'filePins': {}}
        for key, value in [('ROOT', self.root), ('PRIVATE', self.private), ('PARENT', self.parent), ('PARENT_GRANT_SHA256', launch.digest(self.parent / 'closed-session.json')), ('ARTIFACT_SHA256', self.config['artifactSha256'])]:
            item = patch.object(launch, key, value); item.start(); self.addCleanup(item.stop)
        self.repin()

    def write(self, path, content):
        path.write_text(content); path.chmod(0o600)

    def save(self):
        self.write(self.private / 'setup.json', json.dumps(self.config))

    def repin(self):
        self.config['filePins'] = {str(p): launch.digest(p) for p in [self.anchor, self.database, self.private / 'app.jar', self.closed]}
        value = hashlib.sha256(json.dumps(self.config['filePins'], sort_keys=True).encode()).hexdigest()
        item = patch.object(launch, 'PINSET_SHA256', value); item.start(); self.addCleanup(item.stop); self.save()

    def process(self, command, **kwargs):
        if command[0] == '/usr/sbin/lsof':
            self.assertIn('-iTCP:18657', command)
            return subprocess.CompletedProcess(command, 1, '', '')
        self.assertNotIn(str(self.database)[:-6], command)
        self.assertNotIn(str(self.anchor), command)
        copied_db, copied_anchor = Path(command[4] + '.mv.db'), Path(command[5])
        self.assertEqual(self.database.read_bytes(), copied_db.read_bytes())
        self.assertEqual(self.anchor.read_bytes(), copied_anchor.read_bytes())
        self.assertNotIn('SARVAM_API_KEY', kwargs['env'])
        copied_db.write_text('a recovery mutation affects this disposable copy only')
        return subprocess.CompletedProcess(command, 0, 'LEDGER_READY_EXPECTED_BASELINE', '')

    def test_keyless_preflight_opens_only_a_copy_and_preserves_all_originals(self):
        before = {str(p): p.read_bytes() for p in self.root.rglob('*') if p.is_file()}
        with patch.object(launch.subprocess, 'run', side_effect=self.process) as run, patch.object(launch.getpass, 'getpass') as key:
            self.assertEqual(self.config, launch.load_setup()); self.assertEqual(2, run.call_count); key.assert_not_called()
        self.assertEqual(before, {str(p): p.read_bytes() for p in self.root.rglob('*') if p.is_file()})

    def test_changed_or_stopped_baseline_never_opens_original_ledger(self):
        original = self.anchor.read_text()
        for replacement in [original.replace('\n63\n', '\n64\n'), original.replace('\nfalse\nNONE\n', '\ntrue\nUNCERTAIN_DEBIT\n')]:
            self.write(self.anchor, replacement); self.repin()
            with patch.object(launch.subprocess, 'run') as run:
                with self.assertRaisesRegex(launch.shared.Failure, 'BASELINE_CHANGED'): launch.load_setup()
                run.assert_not_called()

    def test_used_scope_never_restarts_or_replenishes(self):
        for name in ['attempted', 'live-session.json', 'closed-session.json', 'app.log', 'app-process.json', 'stop-requested']:
            path = self.private / name; self.write(path, 'fictional used scope')
            with self.subTest(name=name), patch.object(launch.subprocess, 'run') as run:
                with self.assertRaisesRegex(launch.shared.Failure, 'SCOPE_USED_NO_RESTART'): launch.load_setup()
                run.assert_not_called()
            path.unlink()

    def test_budget_service_rate_voice_and_origin_changes_fail_before_process_or_key(self):
        original = copy.deepcopy(self.config)
        for field, value in [('approved', False), ('additionalLimitSubunits', 947_087), ('additionalLimitSubunits', True),
                             ('operationLimit', 33), ('services', ['NARRATION']), ('rates', {}),
                             ('narration', {'model': 'bulbul:v4-pro'}), ('port', 18567), ('origin', 'http://127.0.0.1:18567')]:
            self.config = copy.deepcopy(original); self.config[field] = value; self.save()
            with self.subTest(field=field), patch.object(launch.subprocess, 'run') as run, patch.object(launch.getpass, 'getpass') as key:
                with self.assertRaisesRegex(launch.shared.Failure, 'SCOPE_INVALID'): launch.load_setup()
                run.assert_not_called(); key.assert_not_called()

    def test_changed_prior_closed_scope_or_artifact_fails_without_overwrite(self):
        self.closed.write_text('different closed scope')
        with patch.object(launch.subprocess, 'run') as run:
            with self.assertRaisesRegex(launch.shared.Failure, 'RETAINED_FILE_CHANGED'): launch.load_setup()
            run.assert_not_called()
        self.assertEqual('different closed scope', self.closed.read_text())

    def test_occupied_port_is_never_replaced(self):
        with patch.object(launch.subprocess, 'run', return_value=subprocess.CompletedProcess([], 0, '1234\n', '')) as run:
            with self.assertRaisesRegex(launch.shared.Failure, 'JOURNAL_UPDATE_PORT_BUSY'): launch.load_setup()
            self.assertEqual(1, run.call_count)

    def test_noninteractive_run_never_reads_key_creates_grant_or_starts_app(self):
        with patch.object(launch.sys.stdin, 'isatty', return_value=False), patch.object(launch.getpass, 'getpass') as key, patch.object(launch.subprocess, 'Popen') as app:
            with self.assertRaisesRegex(launch.shared.Failure, 'OWNER_TERMINAL_REQUIRED'): launch.run(self.config)
            key.assert_not_called(); app.assert_not_called()
        self.assertFalse((self.private / 'attempted').exists())

    def test_grant_shares_one_cap_and_exact_catalogue_without_pro(self):
        grant = launch.grant(self.config, dt.datetime(2026, 12, 28, tzinfo=dt.UTC))
        self.assertEqual(2, grant['schemaVersion']); self.assertEqual(947_086, grant['sessionLimitSubunits'])
        self.assertEqual(19_683_747, grant['baselineReservedSubunits'] + grant['sessionLimitSubunits'])
        self.assertEqual(54, grant['baselineOperationCount'] + grant['operationLimit'])
        self.assertEqual(launch.SERVICES, grant['services']); self.assertEqual(launch.NARRATION, grant['narration'])
        self.assertLessEqual(len(grant['priceReview']), 240)

    def test_stop_conditions_preserve_reserved_amount_and_fail_closed(self):
        self.assertFalse(launch.must_close(launch.BASELINE))
        for key, value in [('stopped', True), ('reason', 'UNCERTAIN_DEBIT'), ('reserved', 19_683_747),
                           ('reserved', 18_736_660), ('operations', 54), ('operations', 28), ('sequence', 62)]:
            with self.subTest(key=key): self.assertTrue(launch.must_close({**launch.BASELINE, key: value}))
        self.assertEqual(18_736_661, launch.BASELINE['reserved'])

    def test_child_environment_drops_provider_spring_proxy_and_agent_overrides(self):
        with patch.dict(launch.os.environ, {'SARVAM_API_KEY': 'fictional-env-key', 'SPRING_PROFILES_ACTIVE': 'mock', 'JAVA_TOOL_OPTIONS': 'fictional', 'HTTPS_PROXY': 'http://example.invalid'}):
            self.assertEqual({'PATH', 'HOME', 'TMPDIR', 'LANG'}, set(launch.child_environment()))

    def test_success_passes_key_only_in_child_env_and_closes_without_restarting(self):
        app = Mock(); app.pid = 54321; app.poll.side_effect = [None, 0, 0]
        captured = {}
        def start(command, **kwargs):
            captured.update(command=command, env=dict(kwargs['env']))
            kwargs['stdout'].write('Live processing admission: LIVE_SESSION_READY\n'); kwargs['stdout'].flush(); return app
        response = Mock(); response.status = 200
        response.__enter__ = Mock(return_value=response); response.__exit__ = Mock(return_value=False)
        opener = Mock(); opener.open.return_value = response
        with patch.object(launch.sys.stdin, 'isatty', return_value=True), \
             patch.object(launch.getpass, 'getpass', return_value='fictional-private-test-key'), \
             patch.object(launch, 'load_setup', return_value=self.config), patch.object(launch.subprocess, 'Popen', side_effect=start), \
             patch.object(launch.urllib.request, 'build_opener', return_value=opener), contextlib.redirect_stdout(io.StringIO()) as output, \
             patch.object(launch.sys.stdout, 'isatty', return_value=True):
            launch.run(self.config)
        self.assertEqual('fictional-private-test-key', captured['env']['SARVAM_API_KEY'])
        self.assertNotIn('fictional-private-test-key', repr(captured['command']))
        self.assertNotIn('fictional-private-test-key', output.getvalue())
        for path in self.private.rglob('*'):
            if path.is_file(): self.assertNotIn(b'fictional-private-test-key', path.read_bytes())
        self.assertTrue((self.private / 'closed-session.json').exists()); self.assertFalse((self.private / 'live-session.json').exists())
        self.assertEqual('fictional already closed scope', self.closed.read_text()); app.terminate.assert_not_called()

    def test_start_failure_closes_grant_and_never_leaves_a_key_file(self):
        with patch.object(launch.sys.stdin, 'isatty', return_value=True), \
             patch.object(launch.getpass, 'getpass', return_value='fictional-private-test-key'), \
             patch.object(launch, 'load_setup', return_value=self.config), patch.object(launch.subprocess, 'Popen', side_effect=OSError), \
             contextlib.redirect_stdout(io.StringIO()), patch.object(launch.sys.stdout, 'isatty', return_value=True):
            with self.assertRaises(OSError): launch.run(self.config)
        self.assertTrue((self.private / 'closed-session.json').exists()); self.assertFalse((self.private / 'live-session.json').exists())

    def test_readiness_check_can_inspect_a_copy_while_parent_is_running(self):
        self.write(self.parent / 'live-session.json', 'fictional active parent grant')
        before = {str(p): p.read_bytes() for p in self.parent.iterdir()}
        with patch.object(launch.subprocess, 'run', side_effect=self.process) as process, patch.object(launch.getpass, 'getpass') as key:
            self.assertEqual(self.config, launch.load_setup(allow_running_parent=True)); self.assertEqual(1, process.call_count); key.assert_not_called()
        self.assertEqual(before, {str(p): p.read_bytes() for p in self.parent.iterdir()})

    def test_unready_copy_with_occupied_port_requires_owner_stop_without_repair(self):
        before = {str(p): p.read_bytes() for p in self.root.rglob('*') if p.is_file()}
        with patch.object(launch.subprocess, 'run', return_value=subprocess.CompletedProcess([], 1, '', '')), patch.object(launch.shared, 'free_port', side_effect=launch.shared.Failure('PORT_NOT_FREE')), patch.object(launch.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launch.shared.Failure, 'LEDGER_WAITING_FOR_STOP'): launch.load_setup(allow_running_parent=True)
            key.assert_not_called()
        self.assertEqual(before, {str(p): p.read_bytes() for p in self.root.rglob('*') if p.is_file()})

    def test_unready_copy_after_process_closure_still_fails_closed(self):
        with patch.object(launch.subprocess, 'run', return_value=subprocess.CompletedProcess([], 1, '', '')), patch.object(launch.shared, 'free_port'), patch.object(launch.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launch.shared.Failure, '^DAYS_RETOLD_LEDGER_NOT_READY$'): launch.load_setup(allow_running_parent=True)
            key.assert_not_called()

    def test_active_parent_refuses_launch_before_key_marker_or_process(self):
        self.write(self.parent / 'live-session.json', 'fictional active parent grant')
        with patch.object(launch.subprocess, 'run') as process, patch.object(launch.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launch.shared.Failure, 'PARENT_ACTIVE'): launch.load_setup()
            process.assert_not_called(); key.assert_not_called()
        self.assertFalse((self.private / 'attempted').exists())

    def test_different_parent_cannot_reopen_the_remaining_allowance(self):
        self.write(self.parent / 'closed-session.json', 'different fictional closed scope')
        with patch.object(launch.subprocess, 'run') as process:
            with self.assertRaisesRegex(launch.shared.Failure, 'PARENT_CHANGED'): launch.load_setup()
            process.assert_not_called()



if __name__ == '__main__':
    unittest.main()
