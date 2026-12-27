import copy
import contextlib
import datetime as dt
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('reader_live', Path(__file__).with_name('run-reader-polish-live.py'))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class ReaderLiveTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.root.chmod(0o700)
        self.artifact = self.root / 'fictional.jar'
        self.artifact.write_bytes(b'fictional test artifact, no provider')
        self.artifact.chmod(0o600)
        self.anchor = self.root / 'anchor'
        self.anchor.write_text('days-retold-budget-v1\n6a30ceda-d229-4462-8e9a-aae67f2cf4cd\n22\n9694840\n0\n0\n10\nfalse\nNONE\n')
        self.anchor.chmod(0o600)
        self.config = {'approved': True, 'pricesConfirmed': True, 'baseline': copy.deepcopy(launcher.BASELINE),
                       'additionalLimitSubunits': launcher.LIMIT, 'operationLimit': launcher.OPERATIONS,
                       'services': launcher.SERVICES, 'rates': launcher.RATES, 'port': launcher.PORT, 'origin': launcher.ORIGIN,
                       'planSha256': launcher.digest(launcher.PLAN), 'artifactSha256': launcher.digest(self.artifact),
                       'jar': str(self.artifact), 'anchor': str(self.anchor), 'databaseBase': str(self.root / 'spending'),
                       'ledgerId': '6a30ceda-d229-4462-8e9a-aae67f2cf4cd', 'sessionId': '565d4b9d-5efc-4c19-a413-43a294701a16',
                       'java': '/fixture/java', 'ledgerClasspath': '/fixture/classes', 'ledgerCheckSource': '/fixture/check.java',
                       'cryptoJar': '/fixture/crypto.jar', 'hashSource': '/fixture/hash.java'}
        self.save()
        for target, value in [('PRIVATE', self.root), ('ARTIFACT_SHA256', self.config['artifactSha256'])]:
            item = patch.object(launcher, target, value); item.start(); self.addCleanup(item.stop)

    def save(self):
        path = self.root / 'setup.json'
        path.write_text(json.dumps(self.config)); path.chmod(0o600)

    @staticmethod
    def subprocess_result(command, **_kwargs):
        if command[0] == '/usr/sbin/lsof':
            return subprocess.CompletedProcess(command, 1, '', '')
        return subprocess.CompletedProcess(command, 0, 'LEDGER_READY_EXPECTED_BASELINE', '')

    def test_keyless_preflight_preserves_anchor_and_creates_nothing(self):
        before = self.anchor.read_bytes(); files = sorted(p.name for p in self.root.iterdir())
        with patch.object(launcher.subprocess, 'run', side_effect=self.subprocess_result) as process, patch.object(launcher.getpass, 'getpass') as key:
            self.assertEqual(self.config, launcher.load_setup())
            key.assert_not_called(); self.assertEqual(2, process.call_count)
            self.assertIn('-iTCP:18157', process.call_args_list[0].args[0])
        self.assertEqual(before, self.anchor.read_bytes()); self.assertEqual(files, sorted(p.name for p in self.root.iterdir()))

    def test_stale_baseline_fails_before_ledger_or_key(self):
        self.anchor.write_text(self.anchor.read_text().replace('\n22\n', '\n24\n'))
        with patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.getpass, 'getpass') as key:
            with self.assertRaisesRegex(launcher.shared.Failure, 'BASELINE_CHANGED'): launcher.load_setup()
            process.assert_not_called(); key.assert_not_called()

    def test_used_or_orphan_scope_never_restarts(self):
        for name in ['attempted', 'closed-session.json', 'live-session.json', 'app.jar', 'operator.properties', 'stop-requested']:
            path = self.root / name; path.write_text('fictional used scope'); path.chmod(0o600)
            with self.subTest(name=name), patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaisesRegex(launcher.shared.Failure, 'SCOPE_USED_NO_RESTART'): launcher.load_setup()
                process.assert_not_called()
            path.unlink()

    def test_changed_artifact_rejects_before_key_or_process(self):
        self.artifact.write_bytes(b'changed')
        with patch.object(launcher.subprocess, 'run') as process:
            with self.assertRaisesRegex(launcher.shared.Failure, 'SCOPE_INVALID'): launcher.load_setup()
            process.assert_not_called()

    def test_cap_service_and_operation_expansion_rejected(self):
        original = copy.deepcopy(self.config)
        for field, value in [('approved', False), ('pricesConfirmed', False), ('additionalLimitSubunits', 11000000),
                             ('operationLimit', 8), ('operationLimit', True), ('services', ['STORY', 'NARRATION']), ('port', 8087)]:
            self.config = copy.deepcopy(original); self.config[field] = value; self.save()
            with self.subTest(field=field, value=value), patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaisesRegex(launcher.shared.Failure, 'SCOPE_INVALID'): launcher.load_setup()
                process.assert_not_called()

    def test_occupied_port_does_not_kill_or_replace_its_owner(self):
        with patch.object(launcher.subprocess, 'run', return_value=subprocess.CompletedProcess([], 0, '1234\n', '')) as process:
            with self.assertRaisesRegex(launcher.shared.Failure, 'PORT_NOT_FREE'): launcher.load_setup()
            self.assertEqual(1, process.call_count)
            self.assertEqual('/usr/sbin/lsof', process.call_args.args[0][0])

    def test_noninteractive_launch_never_reads_key_or_starts_process(self):
        with patch.object(launcher.sys.stdin, 'isatty', return_value=False), patch.object(launcher.getpass, 'getpass') as key, patch.object(launcher.subprocess, 'Popen') as app:
            with self.assertRaisesRegex(launcher.shared.Failure, 'OWNER_TERMINAL_REQUIRED'): launcher.run(self.config)
            key.assert_not_called(); app.assert_not_called()
        self.assertFalse((self.root / 'attempted').exists())

    def test_short_password_reprompts_and_space_passphrase_is_hashed_unchanged(self):
        password = 'Fictional Blue Door 123!'; output = io.StringIO()
        with patch.object(launcher.getpass, 'getpass', side_effect=['short', password]) as prompt, patch.object(launcher.subprocess, 'run', return_value=subprocess.CompletedProcess([], 0, '{bcrypt}$2a$10$fictional', '')) as process, contextlib.redirect_stdout(output):
            result = launcher.read_operator_hash(self.config, {'PATH': '/fictional'}, 'FictionalApiKeyValue')
        self.assertEqual('{bcrypt}$2a$10$fictional', result); self.assertEqual(2, prompt.call_count)
        self.assertEqual(password + '\n', process.call_args.kwargs['input'])
        self.assertNotIn(password, output.getvalue()); self.assertIn('12–64', output.getvalue())
        self.assertFalse((self.root / 'attempted').exists())

    def test_whitespace_controls_long_password_and_reused_key_never_reach_hasher(self):
        output = io.StringIO(); credential = 'FictionalApiKeyValue'
        invalid = [' ' * 12, 'x' * 65, 'fictional\tpassword', 'fictional\npassword', 'काल्पनिकpassword', credential]
        with patch.object(launcher.getpass, 'getpass', side_effect=[*invalid, KeyboardInterrupt]), patch.object(launcher.subprocess, 'run') as process, contextlib.redirect_stdout(output):
            with self.assertRaises(KeyboardInterrupt): launcher.read_operator_hash(self.config, {}, credential)
            process.assert_not_called()
        for password in invalid:
            self.assertNotIn(password, output.getvalue())
        self.assertFalse((self.root / 'attempted').exists())

    def test_hash_failure_creates_no_grant_and_does_not_disclose_subprocess_output(self):
        password = 'Fictional Password 123!'
        with patch.object(launcher.getpass, 'getpass', return_value=password), patch.object(launcher.subprocess, 'run', return_value=subprocess.CompletedProcess([], 1, password, password)):
            with self.assertRaisesRegex(launcher.shared.Failure, 'OPERATOR_HASH_FAILED') as failure:
                launcher.read_operator_hash(self.config, {}, 'FictionalApiKeyValue')
        self.assertNotIn(password, str(failure.exception)); self.assertIn('No grant or server', str(failure.exception))
        self.assertFalse((self.root / 'live-session.json').exists())

    def test_invalid_password_does_not_ask_for_key_again_or_start_app(self):
        output = io.StringIO(); credential = 'FictionalApiKeyValue'; password = 'Fictional Blue Door 123!'
        with patch.object(launcher.sys.stdin, 'isatty', return_value=True), patch.object(output, 'isatty', return_value=True), patch.object(launcher.getpass, 'getpass', side_effect=[credential, 'short', password]) as prompt, patch.object(launcher.subprocess, 'run', return_value=subprocess.CompletedProcess([], 0, '{bcrypt}$2a$10$fictional', '')), patch.object(launcher, 'load_setup', side_effect=launcher.shared.Failure('FIXTURE_STOP_BEFORE_GRANT')), patch.object(launcher.subprocess, 'Popen') as app, contextlib.redirect_stdout(output):
            with self.assertRaisesRegex(launcher.shared.Failure, 'FIXTURE_STOP_BEFORE_GRANT'): launcher.run(self.config)
            app.assert_not_called()
        self.assertEqual(3, prompt.call_count)
        self.assertEqual(1, sum('Sarvam API key' in call.args[0] for call in prompt.call_args_list))
        self.assertNotIn(credential, output.getvalue()); self.assertNotIn(password, output.getvalue())
        self.assertFalse((self.root / 'attempted').exists())

    def test_scope_closes_at_seventh_operation_or_uncertain_debit(self):
        state = {**launcher.BASELINE, 'operations': 16, 'reserved': 11_000_000, 'sequence': 34}
        self.assertFalse(launcher.must_close(state))
        self.assertTrue(launcher.must_close({**state, 'operations': 17}))
        self.assertTrue(launcher.must_close({**state, 'stopped': True, 'reason': 'UNCERTAIN_DEBIT'}))
        self.assertTrue(launcher.must_close({**state, 'reserved': launcher.BASELINE['reserved'] - 1}))

    def test_grant_retains_all_holds_and_has_bounded_nonvoice_scope(self):
        now = dt.datetime(2026, 12, 27, tzinfo=dt.UTC); grant = launcher.grant(self.config, now)
        self.assertEqual((9694840, 10, 10000000, 7), tuple(grant[key] for key in ['baselineReservedSubunits', 'baselineOperationCount', 'sessionLimitSubunits', 'operationLimit']))
        self.assertNotIn('NARRATION', grant['services'])
        self.assertEqual(dt.timedelta(hours=1), dt.datetime.fromisoformat(grant['expiresAt']) - now)
        self.assertEqual(self.config['ledgerId'], grant['ledgerId'])

    def test_closed_grant_is_preserved_and_never_reopened(self):
        path = self.root / 'live-session.json'; path.write_text('{"fictional": true}'); path.chmod(0o600)
        launcher.close_grant()
        self.assertFalse(path.exists()); self.assertEqual('{"fictional": true}', (self.root / 'closed-session.json').read_text())
        with self.assertRaisesRegex(launcher.shared.Failure, 'SCOPE_USED_NO_RESTART'): launcher.load_setup()


if __name__ == '__main__':
    unittest.main()
