import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('checkpoint_story', Path(__file__).with_name('run-checkpoint-2-story.py'))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class CheckpointStoryTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='days-retold-checkpoint-fixture-'); self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name); self.root.chmod(0o700)
        self.jar = self.root / 'fixture.jar'; self.jar.write_bytes(b'fictional-artifact')
        self.sha = hashlib.sha256(self.jar.read_bytes()).hexdigest()
        for field, value in [('PRIVATE', self.root), ('ARTIFACT_SHA256', self.sha)]:
            p = patch.object(launcher, field, value); p.start(); self.addCleanup(p.stop)
        self.anchor = self.root / 'anchor'
        self.lines = ['days-retold-budget-v1', 'fictional-ledger', '14', '9122580', '0', '0', '6', 'false', 'NONE']
        self.write_anchor()
        session = {'approved': True, 'pricesConfirmed': True, 'services': ['STORY'], 'allowance': 'INTEGRATION',
                   'baselineReservedSubunits': 9122580, 'baselineOperationCount': 6, 'sessionLimitSubunits': 1000000, 'operationLimit': 1,
                   'rates': {'storyInput': dict(launcher.INPUT_RATE), 'storyOutput': dict(launcher.OUTPUT_RATE)}, 'ledgerId': 'fictional-ledger',
                   'databaseBase': str(self.root / 'absent-ledger'), 'anchor': str(self.anchor)}
        self.config = {'approved': True, 'approvedCredits': 1, 'services': ['STORY'], 'baselineOperationCount': 6,
                       'storyStyle': 'comedy', 'storyLanguage': 'en-IN', 'storyModel': 'sarvam-105b', 'reviewedExcerptCodePoints': 100,
                       'expectedInputTokenBound': 3815, 'billedOutputTokenCap': 768, 'reuseOperatorHash': True, 'session': session,
                       'ledgerId': session['ledgerId'], 'databaseBase': session['databaseBase'], 'anchor': str(self.anchor),
                       'jar': str(self.jar), 'artifactSha256': self.sha, 'java': 'fictional-java',
                       'ledgerClasspath': 'fictional-classpath', 'ledgerCheckSource': 'fictional-check.java'}
        self.write_setup(); self.write('operator.properties', 'fictional operator hash fixture')

    def write(self, name, value):
        p = self.root / name; p.write_text(value); p.chmod(0o600)

    def write_anchor(self): self.write('anchor', '\n'.join(self.lines) + '\n')
    def write_setup(self): self.write('setup.json', json.dumps(self.config))

    def process(self, command, **_kwargs):
        if command[0] == '/usr/sbin/lsof': return SimpleNamespace(returncode=1, stdout='', stderr='')
        return SimpleNamespace(returncode=0, stdout='LEDGER_READY_EXPECTED_BASELINE', stderr='')

    def test_ready_check_preserves_anchor_without_key_grant_or_server(self):
        before = self.anchor.read_bytes()
        with patch.object(launcher.subprocess, 'run', side_effect=self.process), patch.object(launcher.shared.getpass, 'getpass') as key, patch.object(launcher.shared, 'run') as server, patch.object(launcher.sys, 'argv', ['run-checkpoint-2-story.py', '--check']), contextlib.redirect_stdout(io.StringIO()) as output:
            launcher.main(); key.assert_not_called(); server.assert_not_called()
            self.assertIn('CHECKPOINT_READY', output.getvalue())
        self.assertEqual(before, self.anchor.read_bytes()); self.assertFalse((self.root / 'live-session.json').exists())

    def test_only_exact_approved_scope_and_review_metadata_can_reach_a_process(self):
        mutations = [('approved', False), ('approvedCredits', 2), ('services', ['TRANSLATION']), ('baselineOperationCount', 4),
                     ('storyStyle', 'fantasy'), ('storyLanguage', 'hi-IN'), ('storyModel', 'another-model'), ('reviewedExcerptCodePoints', 101),
                     ('expectedInputTokenBound', 3816), ('billedOutputTokenCap', 769)]
        for field, value in mutations:
            with self.subTest(field=field), patch.object(launcher.subprocess, 'run') as process:
                old = self.config[field]; self.config[field] = value; self.write_setup()
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                process.assert_not_called(); self.config[field] = old
        for field, value in [('services', ['STORY', 'TRANSLATION']), ('operationLimit', 2), ('sessionLimitSubunits', 2000000), ('baselineReservedSubunits', 0), ('baselineOperationCount', 4), ('pricesConfirmed', False), ('databaseBase', 'another-ledger')]:
            with self.subTest(field=field), patch.object(launcher.subprocess, 'run') as process:
                old = self.config['session'][field]; self.config['session'][field] = value; self.write_setup()
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                process.assert_not_called(); self.config['session'][field] = old

    def test_used_open_and_closed_markers_cannot_be_overwritten(self):
        for name in ['attempted', 'closed-session.json', 'live-session.json']:
            self.write(name, 'fictional used scope')
            with patch.object(launcher.subprocess, 'run') as process, patch.object(launcher.shared.getpass, 'getpass') as key:
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                process.assert_not_called(); key.assert_not_called()
            (self.root / name).unlink()

    def test_changed_sequence_amount_count_stop_and_other_allowances_are_never_reset(self):
        for index, value in [(2, '15'), (3, '0'), (4, '1'), (5, '1'), (6, '7'), (7, 'true'), (8, 'UNCERTAIN_DEBIT')]:
            old = self.lines[index]; self.lines[index] = value; self.write_anchor(); before = self.anchor.read_bytes()
            with self.subTest(index=index), patch.object(launcher.subprocess, 'run', side_effect=self.process) as process:
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                self.assertEqual(1, process.call_count)
            self.assertEqual(before, self.anchor.read_bytes()); self.lines[index] = old

    def test_wrong_artifact_rates_or_unsafe_files_cannot_launch(self):
        self.jar.write_bytes(b'another fictional build')
        with patch.object(launcher.subprocess, 'run') as process:
            with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
            process.assert_not_called()
        self.jar.write_bytes(b'fictional-artifact')
        for field in ['storyInput', 'storyOutput']:
            for key in ['numeratorSubunits', 'denominatorUnits', 'minimumSubunits']:
                old = self.config['session']['rates'][field][key]; self.config['session']['rates'][field][key] += 1; self.write_setup()
                with patch.object(launcher.subprocess, 'run') as process:
                    with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                    process.assert_not_called()
                self.config['session']['rates'][field][key] = old
        self.write_setup()
        for name in ['setup.json', 'operator.properties']:
            (self.root / name).chmod(0o644)
            with patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                process.assert_not_called()
            (self.root / name).chmod(0o600)
        operator = self.root / 'operator.properties'; operator.rename(self.root / 'fixture-operator'); operator.symlink_to(self.root / 'fixture-operator')
        with patch.object(launcher.subprocess, 'run') as process:
            with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
            process.assert_not_called()

    def test_occupied_port_or_failed_ledger_check_never_prompts(self):
        for result in [SimpleNamespace(returncode=0, stdout='99999', stderr=''), SimpleNamespace(returncode=1, stdout='', stderr='fictional lsof failure')]:
            with patch.object(launcher.subprocess, 'run', return_value=result), patch.object(launcher.shared.getpass, 'getpass') as key:
                with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
                key.assert_not_called()
        with patch.object(launcher.checks, 'require_free_port'), patch.object(launcher.subprocess, 'run', return_value=SimpleNamespace(returncode=1, stdout='fictional check failure')), patch.object(launcher.shared.getpass, 'getpass') as key:
            with self.assertRaises(launcher.shared.SetupFailure): launcher.load_setup()
            key.assert_not_called()

    def test_setup_is_rechecked_after_hidden_key_before_grant(self):
        with patch.object(launcher.subprocess, 'run', side_effect=self.process):
            frozen = launcher.load_setup(); launcher.recheck(frozen)
            self.config['session']['operationLimit'] = 2; self.write_setup()
            with self.assertRaises(launcher.shared.SetupFailure): launcher.recheck(frozen)
        self.assertFalse((self.root / 'live-session.json').exists())

    def test_watcher_keeps_the_old_six_and_closes_on_first_new_reservation(self):
        state = {'integration': 9122580, 'operations': 6, 'stopped': False}
        self.assertFalse(launcher.shared.should_close_grant(state, self.config))
        self.assertTrue(launcher.shared.should_close_grant({**state, 'integration': 9237280, 'operations': 7}, self.config))

    def test_hidden_key_is_only_given_to_child_never_saved_or_printed(self):
        seen = {}
        def start(*_args, **kwargs):
            seen.update(kwargs['env']); raise launcher.shared.SetupFailure('Fictional stop before process creation')
        with patch.object(launcher.shared, 'PRIVATE', self.root), patch.object(launcher.shared.sys.stdin, 'isatty', return_value=True), patch.object(launcher.shared.sys.stdout, 'isatty', return_value=True), patch.object(launcher.shared.getpass, 'getpass', return_value='fictional-checkpoint-key'), patch.object(launcher.shared.os, 'environ', {'SARVAM_API_KEY': 'fictional-old-key'}), patch.object(launcher.shared, 'stop_prepared_mock'), patch.object(launcher.shared.subprocess, 'Popen', side_effect=start), patch('builtins.print') as output:
            with self.assertRaises(launcher.shared.SetupFailure): launcher.shared.run(self.config, before_session=lambda: None)
            self.assertEqual('fictional-checkpoint-key', seen['SARVAM_API_KEY']); self.assertNotIn('fictional-checkpoint-key', str(output.call_args_list))
        for path in self.root.iterdir():
            if path.is_file(): self.assertNotIn(b'fictional-checkpoint-key', path.read_bytes())

    def test_importing_checkpoint_checks_does_not_change_the_original_transcription_scope(self):
        spec = importlib.util.spec_from_file_location('separate_transcription', Path(__file__).with_name('run-one-transcription.py'))
        original = importlib.util.module_from_spec(spec); spec.loader.exec_module(original)
        self.assertEqual((8518940, 4, 10), (original.BASELINE_RESERVED, original.BASELINE_OPERATIONS, original.BASELINE_SEQUENCE))
        self.assertEqual((9122580, 6, 14), (launcher.checks.BASELINE_RESERVED, launcher.checks.BASELINE_OPERATIONS, launcher.checks.BASELINE_SEQUENCE))


if __name__ == '__main__': unittest.main()
