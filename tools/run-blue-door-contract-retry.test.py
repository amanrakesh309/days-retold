import contextlib
import copy
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(filename))
    value = importlib.util.module_from_spec(spec); spec.loader.exec_module(value)
    return value


retry = module('contract_retry_launcher', 'run-blue-door-contract-retry.py')
fixtures = module('blue_door_test_fixtures', 'run-blue-door.test.py')


class ContractRetryTest(unittest.TestCase):
    write = fixtures.BlueDoorTest.write
    write_setup = fixtures.BlueDoorTest.write_setup
    set_anchor = fixtures.BlueDoorTest.set_anchor
    process = fixtures.BlueDoorTest.process
    start = fixtures.BlueDoorTest.start
    pump = fixtures.BlueDoorTest.pump
    fixture_run = fixtures.BlueDoorTest.fixture_run

    def setUp(self):
        self.engine = retry.load_engine()
        self.assertEqual('p7-blue-door-contract-retry', self.engine.PRIVATE.name)
        self.assertEqual([1], list(self.engine.stage_numbers()))
        self.assertEqual({'sequence':20, 'reserved':9530980, 'operations':9, 'stopped':False, 'reason':'NONE'}, self.engine.BASELINE)
        self.assertEqual(200000, self.engine.LIMIT)
        self.assertEqual([163860], self.engine.BOUNDS)
        self.assertEqual('57a725acb2e9831d7cf1a4144bc533bd5220c1aee697ca6bc7d7f0fecd091994', self.engine.ARTIFACT_SHA256)
        target = patch.object(fixtures, 'launcher', self.engine); target.start(); self.addCleanup(target.stop)
        fixtures.BlueDoorTest.setUp(self)
        self.config.update(operationLimit=1, additionalLimitSubunits=200000)
        self.amounts = [163860]; self.write_setup()

    def refuse_restart(self):
        with patch.object(self.engine.getpass, 'getpass') as key, patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.Failure, 'NO_RESTART'): self.engine.load_setup(require_approval=True)
            key.assert_not_called(); process.assert_not_called()

    def test_exactly_one_child_one_operation_and_tighter_reservation_ceiling(self):
        with self.fixture_run() as (key, _http, output):
            self.engine.run(self.config); key.assert_called_once()
        self.assertEqual(1, len(self.children)); self.assertEqual(1, len(self.grants))
        grant = self.grants[0]
        self.assertEqual((9530980, 9, 1, 163860), (grant['baselineReservedSubunits'], grant['baselineOperationCount'], grant['operationLimit'], grant['sessionLimitSubunits']))
        self.assertEqual(['STORY'], grant['services']); self.assertIn('0.2', grant['priceReview'])
        progress = self.engine.read_progress()
        self.assertEqual(('complete', 1, 22, 10, 9694840), (progress['state'], progress['completedStages'], progress['latest']['sequence'], progress['latest']['operations'], progress['latest']['reserved']))
        self.assertEqual(9730980, progress['overallCeiling'])
        self.assertIn('Stage 1/1 ready', output.getvalue()); self.assertIn('CONTRACT_RETRY_COMPLETE', output.getvalue())
        self.assertNotIn('Stage 2', output.getvalue()); self.assertFalse(self.engine.stage_path(2).exists())
        self.assertTrue((self.engine.stage_path(1)/'closed-session.json').is_file()); self.refuse_restart()

    def test_unapproved_default_refuses_before_key_grant_http_or_process(self):
        fixtures.BlueDoorTest.test_unapproved_default_launch_refuses_before_any_key_marker_process_or_http(self)

    def test_reviewed_manifest_has_one_required_blue_door_and_no_approved_memory(self):
        self.assertEqual(retry.ROOT/'docs/progress/P7/blue-door-contract-retry-inputs.json', self.engine.INPUTS)
        payload = self.engine.INPUTS.read_bytes()
        self.assertEqual(self.engine.INPUTS_SHA256, hashlib.sha256(payload).hexdigest())
        inputs = json.loads(payload)
        self.assertTrue(inputs['fictional']); self.assertEqual('en-IN', inputs['outputLanguage'])
        self.assertEqual(1, len(inputs['paidCalls']))
        call = inputs['paidCalls'][0]
        self.assertEqual((1, 'first', 'fantasy'), (call['step'], call['entry'], call['style']))
        request = inputs['reviewedRequest']
        self.assertEqual(inputs['entries']['first'], request['excerpt'])
        self.assertEqual(('fantasy', 'en-IN'), (request['style'], request['language']))
        context = request['context']
        self.assertEqual({'setting', 'requiredDetail'}, set(context))
        self.assertEqual(inputs['world'], context['setting'])
        self.assertEqual({'kind':'place', 'name':'Blue Door'}, context['requiredDetail'])
        self.assertFalse(context.get('facts'))
        for field in ['protagonistAlias', 'nameHint', 'recap', 'openThread']:
            self.assertFalse(context.get(field), field)
        self.assertEqual(0, inputs['automaticRetries']); self.assertEqual([], inputs['otherServicesIncluded'])
        self.assertFalse(inputs['resetOrReplaceOriginal']); self.assertFalse(inputs['oldScopeReusable'])

    def test_reviewed_request_rejects_missing_changed_or_extra_memory_fields(self):
        reviewed = json.loads(self.engine.INPUTS.read_bytes())
        changes = [
            ('requiredDetail', None),
            ('requiredDetail', {'kind':'object', 'name':'Blue Door'}),
            ('requiredDetail', {'kind':'place', 'name':'Red Tower'}),
            ('facts', [{'kind':'place', 'name':'Blue Door', 'fact':'A fictional unapproved fact.'}]),
            ('protagonistAlias', 'Unapproved Alias'),
            ('nameHint', 'Unapproved Hint'),
            ('recap', 'A fictional unapproved recap.'),
            ('openThread', 'A fictional unapproved thread.'),
        ]
        for field, value in changes:
            altered = copy.deepcopy(reviewed)
            altered['reviewedRequest']['context'][field] = value
            self.write('changed-manifest.json', json.dumps(altered))
            path = self.root/'changed-manifest.json'
            with self.subTest(field=field, value=value), patch.object(self.engine,'INPUTS',path), patch.object(self.engine,'INPUTS_SHA256',hashlib.sha256(path.read_bytes()).hexdigest()), patch.object(self.engine.subprocess,'run') as process, patch.object(self.engine.getpass,'getpass') as key:
                with self.assertRaisesRegex(self.engine.Failure,'REQUIRED_DETAIL_PLAN_INVALID'): self.engine.check_plan()
                process.assert_not_called(); key.assert_not_called()

    def test_second_review_is_not_an_available_command(self):
        with patch.object(self.engine.sys, 'argv', ['run-blue-door-contract-retry.py', '--review-stage', '2', '--decision', 'pass']), patch.object(self.engine.getpass, 'getpass') as key, patch.object(self.engine.subprocess, 'run') as process, contextlib.redirect_stderr(io.StringIO()):
            with self.assertRaises(SystemExit): self.engine.main()
            key.assert_not_called(); process.assert_not_called()

    def test_stale_baseline_fails_before_opening_ledger(self):
        self.set_anchor({**self.engine.BASELINE, 'sequence':22, 'operations':10, 'reserved':9694840})
        before = self.anchor_path.read_bytes()
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.Failure, 'BASELINE_CHANGED'): self.engine.load_setup()
            process.assert_not_called()
        self.assertEqual(before, self.anchor_path.read_bytes())

    def test_prior_scope_baselines_cannot_open_the_ledger_or_restore_a_hold(self):
        for state in [
            {'sequence':16, 'reserved':9237280, 'operations':7, 'stopped':False, 'reason':'NONE'},
            {'sequence':18, 'reserved':9376800, 'operations':8, 'stopped':False, 'reason':'NONE'},
        ]:
            self.set_anchor(state); before = self.anchor_path.read_bytes()
            with self.subTest(state=state), patch.object(self.engine.subprocess, 'run') as process, patch.object(self.engine.getpass, 'getpass') as key:
                with self.assertRaisesRegex(self.engine.Failure, 'BASELINE_CHANGED'): self.engine.load_setup(require_approval=True)
                process.assert_not_called(); key.assert_not_called()
            self.assertEqual(before, self.anchor_path.read_bytes())

    def test_old_cap_and_four_step_scope_cannot_be_reused(self):
        for field, value in [('operationLimit',4), ('operationLimit',True), ('additionalLimitSubunits',1000000), ('stageReservationBounds',[139520,343020,343200,113800]), ('stageReservationBounds',[154180]), ('baseline',{'sequence':16,'reserved':9237280,'operations':7,'stopped':False,'reason':'NONE'}), ('baseline',{'sequence':18,'reserved':9376800,'operations':8,'stopped':False,'reason':'NONE'})]:
            original = copy.deepcopy(self.config[field]); self.config[field] = value; self.write_setup()
            with self.subTest(field=field), patch.object(self.engine.subprocess, 'run') as process:
                with self.assertRaises(self.engine.Failure): self.engine.load_setup()
                process.assert_not_called()
            self.config[field] = original
        self.write_setup()

    def test_every_orphan_stage_path_is_preserved_and_refused(self):
        for name, kind in [('stage-2','file'),('stage-99','directory'),('stage-dangling','symlink')]:
            path = self.root/name
            if kind=='directory': path.mkdir(mode=0o700)
            elif kind=='symlink': path.symlink_to(self.root/'absent-target')
            else: self.write(name,'fictional orphan')
            with self.subTest(name=name), patch.object(self.engine.subprocess, 'run') as process:
                with self.assertRaisesRegex(self.engine.Failure,'NO_RESTART'): self.engine.load_setup()
                process.assert_not_called(); self.assertTrue(path.exists() or path.is_symlink())
            if kind=='directory': path.rmdir()
            else: path.unlink()

    def test_tampered_engine_cannot_be_imported(self):
        with patch.object(retry,'ENGINE_SHA256','0'*64), self.assertRaisesRegex(ValueError,'ENGINE_CHANGED'):
            retry.load_engine()

    def test_verified_engine_bytes_are_used_even_if_its_path_changes_after_read(self):
        source = retry.ROOT/'tools/run-blue-door.py'
        target = self.root/'tools/run-blue-door.py'; target.parent.mkdir(); target.write_bytes(source.read_bytes())
        original = Path.read_bytes
        def replaced(path):
            payload = original(path)
            if path==target: path.write_text('raise AssertionError("Unverified replacement executed")\n')
            return payload
        with patch.object(retry,'ROOT',self.root), patch.object(Path,'read_bytes',replaced):
            checked = retry.load_engine()
        self.assertEqual([1],list(checked.stage_numbers()))
        self.assertEqual(9530980,checked.BASELINE['reserved'])

    def test_changed_candidate_or_input_manifest_blocks_before_process(self):
        self.jar.write_bytes(b'fictional modified candidate')
        with patch.object(self.engine.subprocess,'run') as process:
            with self.assertRaisesRegex(self.engine.Failure,'ARTIFACT_CHANGED'): self.engine.load_setup()
            process.assert_not_called()
        self.jar.write_bytes(b'fictional-app')
        altered = self.root/'manifest.json'; altered.write_bytes(self.engine.INPUTS.read_bytes()+b' ')
        with patch.object(self.engine,'INPUTS',altered), patch.object(self.engine.subprocess,'run') as process:
            with self.assertRaisesRegex(self.engine.Failure,'INPUTS_CHANGED'): self.engine.load_setup()
            process.assert_not_called()

    def test_failed_quality_review_retains_hold_and_never_starts_another_child(self):
        def stop(delay):
            p = json.loads((self.root/'progress.json').read_text())
            if p['state']=='awaiting_review': self.engine.record_review(1,'stop')
            else: self.pump(delay)
        with self.fixture_run(stop), self.assertRaisesRegex(self.engine.Failure,'OPERATOR_REJECTED'):
            self.engine.run(self.config)
        self.assertEqual(9694840,self.engine.anchor(self.config)['reserved']); self.assertEqual(1,len(self.children)); self.refuse_restart()

    def test_startup_failure_preserves_unused_scope_marker_and_blocks_restart(self):
        def failed(command,**kwargs):
            child = self.start(command,**kwargs); child.code=1; return child
        with self.fixture_run(), patch.object(self.engine.subprocess,'Popen',side_effect=failed), self.assertRaisesRegex(self.engine.Failure,'SERVER_START_FAILED'):
            self.engine.run(self.config)
        self.assertEqual(self.engine.BASELINE,self.engine.anchor(self.config)); self.refuse_restart()

    def test_interruption_keeps_hold_and_blocks_restart(self):
        def interrupt(delay):
            if json.loads((self.root/'progress.json').read_text())['state']=='in_flight': raise KeyboardInterrupt
            self.pump(delay)
        with self.fixture_run(interrupt), self.assertRaises(KeyboardInterrupt): self.engine.run(self.config)
        self.assertEqual(9694840,self.engine.anchor(self.config)['reserved']); self.refuse_restart()

    def test_overall_overrun_stops_without_refunding(self):
        def overrun(_delay): self.set_anchor({**self.engine.BASELINE,'sequence':21,'operations':10,'reserved':9730981})
        with self.fixture_run(overrun), self.assertRaisesRegex(self.engine.Failure,'OVERALL_CAP_EXCEEDED'):
            self.engine.run(self.config)
        self.assertEqual(9730981,self.engine.anchor(self.config)['reserved']); self.refuse_restart()

    def test_reservation_above_reviewed_stage_bound_stops_below_overall_cap(self):
        self.amounts = [163861]
        with self.fixture_run(), self.assertRaisesRegex(self.engine.Failure,'UNEXPECTED_PROGRESS'):
            self.engine.run(self.config)
        self.assertEqual(9694841,self.engine.anchor(self.config)['reserved'])
        self.assertEqual(1,len(self.children)); self.assertEqual(1,len(self.grants))
        self.assertTrue((self.engine.stage_path(1)/'closed-session.json').is_file()); self.refuse_restart()


if __name__ == '__main__': unittest.main()
