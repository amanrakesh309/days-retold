import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock,patch

spec=importlib.util.spec_from_file_location('translation_retry',Path(__file__).with_name('run-translation-retry.py'))
retry=importlib.util.module_from_spec(spec)
spec.loader.exec_module(retry)


class RetrySetupTest(unittest.TestCase):
    def test_missing_approval_stops_before_any_key_or_process(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);p=root/'setup.json';p.write_text('{"approved":false}');p.chmod(0o600)
            with patch.object(retry,'PRIVATE',root),patch.object(retry.subprocess,'run') as process,patch.object(retry.shared.getpass,'getpass') as key:
                with self.assertRaises(retry.shared.SetupFailure):retry.load_setup()
                process.assert_not_called();key.assert_not_called()

    def test_check_never_applies_review_or_starts_the_key_prompt(self):
        with patch.object(retry,'load_setup',return_value={}),patch.object(retry.sys,'argv',['retry','--check']),patch.object(retry.shared,'run') as run,patch.object(retry,'apply_review') as apply,contextlib.redirect_stdout(io.StringIO()) as output:
            retry.main();run.assert_not_called();apply.assert_not_called();self.assertIn('ledger remains stopped',output.getvalue())

    def test_review_failure_stops_before_the_server_is_started(self):
        with patch.object(retry.subprocess,'run',return_value=SimpleNamespace(returncode=1,stdout='')) as process:
            with self.assertRaises(retry.shared.SetupFailure):retry.apply_review({'java':'fictional-java','jar':'fictional.jar'})
            self.assertIn('--apply=',process.call_args.args[0][-1])

    def test_existing_review_receipt_blocks_the_scope_before_any_key(self):
        config={'approved':True,'approvedCredits':3,'services':['TRANSLATION'],'baselineOperationCount':2,'expectedSourceUnits':698,'reuseOperatorHash':True,
            'session':{'services':['TRANSLATION'],'allowance':'INTEGRATION','sessionLimitSubunits':3000000,'baselineReservedSubunits':2934940,'baselineOperationCount':2,'operationLimit':1,'approved':True,'pricesConfirmed':True}}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);p=root/'setup.json';p.write_text(json.dumps(config));p.chmod(0o600);(root/'budget-review-receipt.json').write_text('used fixture')
            with patch.object(retry,'PRIVATE',root),patch.object(retry.subprocess,'run') as process,patch.object(retry.shared.getpass,'getpass') as key:
                with self.assertRaises(retry.shared.SetupFailure):retry.load_setup()
                process.assert_not_called();key.assert_not_called()

    def test_approved_preflight_checks_only_metadata_and_rejects_more_than_one_operation(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);jar=root/'fixture.jar';jar.write_bytes(b'fictional-artifact');anchor=root/'anchor'
            anchor.write_text('days-retold-budget-v1\nfictional-ledger\n4\n2934940\n0\n0\n2\ntrue\nUNCERTAIN_DEBIT\n');anchor.chmod(0o600)
            session={'services':['TRANSLATION'],'allowance':'INTEGRATION','sessionLimitSubunits':3000000,'baselineReservedSubunits':2934940,'baselineOperationCount':2,'operationLimit':1,'approved':True,'pricesConfirmed':True,
                'rates':{'translation':{'numeratorSubunits':4000000,'denominatorUnits':1000,'minimumSubunits':0}},'ledgerId':'fictional-ledger','databaseBase':str(root/'absent-budget'),'anchor':str(anchor)}
            config={'approved':True,'approvedCredits':3,'services':['TRANSLATION'],'baselineOperationCount':2,'expectedSourceUnits':698,'reuseOperatorHash':True,'session':session,
                'jar':str(jar),'artifactSha256':hashlib.sha256(jar.read_bytes()).hexdigest(),'java':'fictional-java','ledgerId':'fictional-ledger','databaseBase':str(root/'absent-budget'),'anchor':str(anchor)}
            review={'approved':True,'decision':'RETAIN_ALL_RESERVATIONS','expectedSequence':4,'expectedOperations':2,'integrationReservedSubunits':2934940,'betaReservedSubunits':0,'demoReservedSubunits':0,'expectedStopReason':'UNCERTAIN_DEBIT',
                'ledgerId':'fictional-ledger','databaseBase':str(root/'absent-budget'),'anchor':str(anchor)}
            for name,value in [('setup.json',json.dumps(config)),('budget-review.json',json.dumps(review)),('operator.properties','fictional hash fixture')]:
                p=root/name;p.write_text(value);p.chmod(0o600)
            before=anchor.read_bytes()
            with patch.object(retry,'PRIVATE',root),patch.object(retry.subprocess,'run',return_value=SimpleNamespace(returncode=0,stdout='BUDGET_REVIEW_METADATA_READY_NO_MUTATION')) as process,patch.object(retry.shared.getpass,'getpass') as key:
                self.assertEqual(1,retry.load_setup()['session']['operationLimit']);self.assertIn('--check=',process.call_args.args[0][-1]);key.assert_not_called()
                self.assertEqual(before,anchor.read_bytes());self.assertFalse((root/'budget-review-receipt.json').exists())
                config['session']['operationLimit']=2;(root/'setup.json').write_text(json.dumps(config))
                with self.assertRaises(retry.shared.SetupFailure):retry.load_setup()

    def test_failed_explicit_review_callback_precedes_grant_creation_or_server_start(self):
        before=Mock(side_effect=retry.shared.SetupFailure('fictional review stopped'))
        with patch.object(retry.shared.sys.stdin,'isatty',return_value=True),patch.object(retry.shared.sys.stdout,'isatty',return_value=True),patch.object(retry.shared.getpass,'getpass',return_value='fictional-test-key'),patch.object(retry.shared,'private_file'),patch.object(retry.shared,'write_session') as grant,patch.object(retry.shared.subprocess,'Popen') as server:
            with self.assertRaises(retry.shared.SetupFailure):retry.shared.run({'reuseOperatorHash':True,'sessionDescription':'Fictional callback test; no server or provider is started.'},before_session=before)
            before.assert_called_once();grant.assert_not_called();server.assert_not_called()


if __name__=='__main__':unittest.main()
