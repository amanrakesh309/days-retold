import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('one_story_launcher', Path(__file__).with_name('run-one-story.py'))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class SingleStoryLauncherTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='days-retold-launcher-fixture-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def write(self, name, content):
        path = self.root / name
        path.write_text(content)
        path.chmod(0o600)
        return path

    def test_anchor_identity_and_count_are_checked_without_content(self):
        anchor = self.write('anchor', 'days-retold-budget-v1\nfictional-ledger\n2\n100\n0\n0\n1\nfalse\nNONE\n')
        self.assertEqual(1, launcher.anchor_state(anchor, 'fictional-ledger')['operations'])
        with self.assertRaises(launcher.SetupFailure):
            launcher.anchor_state(anchor, 'another-ledger')
        anchor.write_text('days-retold-budget-v1\nfictional-ledger\n')
        with self.assertRaises(launcher.SetupFailure):
            launcher.anchor_state(anchor, 'fictional-ledger')

    def test_public_permissions_and_symlink_are_rejected(self):
        target = self.write('private.json', '{}')
        target.chmod(0o644)
        with self.assertRaises(launcher.SetupFailure):
            launcher.private_file(target)
        target.chmod(0o600)
        link = self.root / 'link'
        link.symlink_to(target)
        with self.assertRaises(launcher.SetupFailure):
            launcher.private_file(link)

    def test_first_reservation_revokes_original_grant_and_records_no_retry(self):
        session = self.write('live-session.json', '{"fictional": true}')
        attempted = self.root / 'attempted'
        launcher.revoke(session, attempted)
        self.assertFalse(session.exists())
        self.assertTrue((self.root / 'closed-session.json').exists())
        self.assertIn('No automatic retry', attempted.read_text())
        with self.assertRaises(FileExistsError):
            launcher.revoke(session, attempted)

    def test_used_attempt_blocks_start_before_any_key_or_process(self):
        self.write('setup.json', json.dumps({'approvedCredits': 1, 'services': ['STORY']}))
        self.write('attempted', 'already reserved')
        with patch.object(launcher, 'PRIVATE', self.root), patch.object(launcher.getpass, 'getpass') as prompt, patch.object(launcher.subprocess, 'run') as process:
            with self.assertRaises(launcher.SetupFailure):
                launcher.load_setup()
            prompt.assert_not_called()
            process.assert_not_called()

    def test_check_never_prompts_for_a_key_or_launches_a_server(self):
        with patch.object(launcher, 'load_setup', return_value={}), patch.object(launcher, 'run') as run, patch.object(launcher.getpass, 'getpass') as prompt, patch.object(launcher.os, 'umask'), patch.object(launcher.sys, 'argv', ['run-one-story.py', '--check']), contextlib.redirect_stdout(io.StringIO()) as output:
            launcher.main()
            prompt.assert_not_called()
            run.assert_not_called()
            self.assertIn('no key read', output.getvalue())

    def test_watcher_keeps_a_nonzero_baseline_and_closes_only_new_work(self):
        config = {'baselineOperationCount': 1, 'session': {'baselineReservedSubunits': 142940}}
        baseline = {'operations': 1, 'integration': 142940, 'stopped': False}
        self.assertFalse(launcher.should_close_grant(baseline, config))
        self.assertTrue(launcher.should_close_grant({**baseline, 'operations': 2}, config))
        self.assertTrue(launcher.should_close_grant({**baseline, 'operations': 0}, config))
        self.assertTrue(launcher.should_close_grant({**baseline, 'integration': 0}, config))
        self.assertTrue(launcher.should_close_grant({**baseline, 'stopped': True}, config))


if __name__ == '__main__':
    unittest.main()
