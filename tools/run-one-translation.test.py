import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('translation_launcher', Path(__file__).with_name('run-one-translation.py'))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


class TranslationLauncherTest(unittest.TestCase):
    def test_existing_reservation_must_match_exactly(self):
        config = {'baselineOperationCount': 1, 'session': {'baselineReservedSubunits': 142940}}
        state = {'operations': 1, 'integration': 142940, 'beta': 0, 'demo': 0, 'stopped': False}
        launcher.verify_baseline(config, state)
        for changed in ({'integration': 0}, {'operations': 0}, {'operations': 2}, {'stopped': True}, {'demo': 1}, {'beta': 1}):
            with self.subTest(changed=changed), self.assertRaises(launcher.shared.SetupFailure):
                launcher.verify_baseline(config, {**state, **changed})

    def test_used_translation_stops_before_any_key_or_process(self):
        with tempfile.TemporaryDirectory(prefix='days-retold-translation-fixture-') as directory:
            root = Path(directory)
            setup = {'approvedCredits': 3, 'services': ['TRANSLATION'], 'reuseOperatorHash': True,
                     'session': {'services': ['TRANSLATION'], 'allowance': 'INTEGRATION', 'sessionLimitSubunits': 3000000, 'approved': True, 'pricesConfirmed': True}}
            path = root / 'setup.json'; path.write_text(json.dumps(setup)); path.chmod(0o600)
            (root / 'attempted').write_text('used fixture')
            with patch.object(launcher, 'PRIVATE', root), patch.object(launcher.shared.getpass, 'getpass') as prompt, patch.object(launcher.subprocess, 'run') as process:
                with self.assertRaises(launcher.shared.SetupFailure):
                    launcher.load_setup()
                prompt.assert_not_called(); process.assert_not_called()

    def test_check_never_prompts_or_starts_server(self):
        with patch.object(launcher, 'load_setup', return_value={}), patch.object(launcher.shared, 'run') as start, patch.object(launcher.os, 'umask'), patch.object(launcher.sys, 'argv', ['run-one-translation.py', '--check']), contextlib.redirect_stdout(io.StringIO()) as output:
            launcher.main()
            start.assert_not_called()
            self.assertIn('previous story reservation preserved', output.getvalue())


if __name__ == '__main__':
    unittest.main()
