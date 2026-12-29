import contextlib
import copy
import datetime as dt
import importlib.util
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

target = Path(__file__).with_name('run-negation-finish.py')
finish = None
if target.exists():
    spec = importlib.util.spec_from_file_location('negation_finish', target)
    finish = importlib.util.module_from_spec(spec); spec.loader.exec_module(finish)


class NegationFinishRunTest(unittest.TestCase):
    def setUp(self):
        self.assertIsNotNone(finish, "A fresh bounded launcher is required; old cancelled scopes must remain closed.")
        self.temporary = tempfile.TemporaryDirectory(); self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name); self.root.chmod(0o700)
        self.parent = self.root / 'parent'; self.parent.mkdir(mode=0o700)
        self.child = self.root / 'child'; self.child.mkdir(mode=0o700)
        self.review = self.root / 'review'; self.review.mkdir(mode=0o700)
        self.cancelled = self.root / 'cancelled'; self.cancelled.mkdir(mode=0o700)
        self.plan = self.root / 'plan.json'
        for key, value in [('PRIVATE', self.child), ('PARENT', self.parent), ('REVIEW', self.review), ('CANCELLED', self.cancelled), ('PLAN', self.plan)]:
            item = patch.object(finish, key, value); item.start(); self.addCleanup(item.stop)
        self.engine = finish.load_engine()
        self.jar = self.root / 'fixture.jar'; self.write(self.jar, 'fictional artifact')
        self.engine.ARTIFACT_SHA256 = self.engine.digest(self.jar)
        self.plan_data = {'schemaVersion': 1,
         'approved': False,
         'budgetTopUpApproved': False,
         'fictional': True,
         'purpose': 'Final Hindi scene/book titles and a complete title/scene translation of the unchanged '
                    'first accepted fictional chapter; keep every reservation.',
         'retainedRemainderSubunits': 1629700,
         'requestedTopUpSubunits': 370300,
         'ownerAuthorisedMaximumFreshCapSubunits': 5000000,
         'maximumNewReservedSubunits': 2000000,
         'absoluteReservedCeilingSubunits': 15135747,
         'originalAbsoluteReservedCeilingSubunits': 19694840,
         'operationLimit': 2,
         'absoluteOperationCeiling': 23,
         'maximumProviderRequests': 3,
         'executionOrder': ['TRANSLATION', 'STORY'],
         'automaticRetries': 0,
         'repairCalls': 0,
         'narrationCalls': 0,
         'candidateSha256': 'ffab9bfe697d67ac1058e923de240139143dab7a5e177649699260c9a35afe6a',
         'quotedReservationSubunits': 1783080,
         'paidCalls': [{'service': 'STORY',
                        'excerpt': 'मैंने प्रस्ताव नहीं भेजा।',
                        'style': 'fantasy',
                        'language': 'hi-IN',
                        'context': {'setting': 'A city of lanterns at dusk, with doors that open onto '
                                               'unexpected streets.'},
                        'acceptIntoBook': False,
                        'review': 'Native Hindi scene title and proposed book title, negation intact; replace '
                                  'only the existing unaccepted preview after confirmation.'},
                       {'service': 'TRANSLATION',
                        'source': 'Existing first accepted fictional English chapter; whole source unchanged, '
                                  'not shortened.',
                        'sourceTitleCharacters': 20,
                        'sourceSceneCharacters': 362,
                        'maximumCharacters': 800,
                        'maximumTitleCharacters': 80,
                        'sourceLanguage': 'en-IN',
                        'targetLanguage': 'hi-IN',
                        'translateTitle': True,
                        'preserveNames': ['Kaelen', 'Blue Door'],
                        'providerRequests': 2,
                        'review': 'Refresh both title and scene once. Review natural wording and exact names. '
                                  'Keep the previous translation as reference, then toggle/reload without a new '
                                  'operation.'}],
         'stop': 'Stop on provider, validation, budget or required-content failure. No automatic retries, '
                 'repairs, narration, acceptance, refunds, resets or old-scope restart.',
         'budgetStatus': 'Awaiting explicit answer to the 0.25-credit top-up question; this plan cannot enable '
                         'live work while unapproved.'}
        self.plan_data.update(approved=True, budgetTopUpApproved=True, candidateSha256=self.engine.ARTIFACT_SHA256)
        self.write(self.plan, json.dumps(self.plan_data))
        self.anchor = self.root / 'anchor'
        self.write(self.anchor, 'days-retold-budget-v1\n6a30ceda-d229-4462-8e9a-aae67f2cf4cd\n47\n13135747\n0\n0\n21\nfalse\nNONE\n')
        self.config = {'approved': True, 'pricesConfirmed': True, 'baseline': {'sequence': 47, 'reserved': 13135747, 'operations': 21, 'stopped': False, 'reason': 'NONE'},
                       'additionalLimitSubunits': 2000000, 'operationLimit': 2, 'services': self.engine.SERVICES,
                       'rates': self.engine.RATES, 'port': 18157, 'origin': 'http://localhost:18157',
                       'planSha256': self.engine.digest(self.engine.PLAN), 'artifactSha256': self.engine.ARTIFACT_SHA256,
                       'jar': str(self.jar), 'anchor': str(self.anchor), 'databaseBase': str(self.root / 'spending'),
                       'ledgerId': '6a30ceda-d229-4462-8e9a-aae67f2cf4cd', 'sessionId': '565d4b9d-5efc-4c19-a413-43a294701a16',
                       'java': '/fixture/java', 'ledgerClasspath': '/fixture/classes', 'ledgerCheckSource': '/fixture/check.java',
                       'cryptoJar': '/fixture/crypto.jar', 'hashSource': '/fixture/hash.java', 'reuseOperatorHash': True}
        self.parent_grant = {**self.engine.grant(self.config, dt.datetime(2020, 1, 1, tzinfo=dt.UTC)),
                             'sessionId': 'd194570a-b78d-4f4d-9989-0a2b950636bb',
                             'baselineReservedSubunits': 12917987, 'baselineOperationCount': 20,
                             'sessionLimitSubunits': 1847460, 'operationLimit': 2,
                             'services': ['STORY', 'TRANSLATION']}
        self.write(self.parent / 'closed-session.json', json.dumps(self.parent_grant))
        self.write(self.parent / 'attempted', 'fictional used scope')
        self.write(self.parent / 'stop-requested', '{}')
        self.hash = '{bcrypt}$2a$10$' + 'A' * 53
        operator = 'twisted-diary.operator.username=operator\ntwisted-diary.operator.password-hash=' + self.hash + '\n'
        self.write(self.parent / 'operator.properties', operator)
        self.write(self.child / 'reused-operator.properties', operator)
        self.config.update(parentClosedSha256=self.engine.digest(self.parent / 'closed-session.json'),
                           parentSessionId=self.parent_grant['sessionId'], operatorHashSha256=self.engine.digest(self.parent / 'operator.properties'))
        self.approved_review = {'approved': True, 'decision': 'RETAIN_ALL_RESERVATIONS', 'expectedSequence': 44,
                                'expectedOperations': 20, 'integrationReservedSubunits': 12917987, 'betaReservedSubunits': 0,
                                'demoReservedSubunits': 0, 'expectedStopReason': 'UNCERTAIN_DEBIT',
                                **{key: self.config[key] for key in ['databaseBase', 'anchor', 'ledgerId']}}
        self.receipt = {'status': 'REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS', 'expectedPreviousSequence': 44, 'nextSequence': 45,
                        'operationCount': 20, 'integrationReservedSubunits': 12917987, 'paidRequests': 0}
        self.write(self.review / 'budget-review.json', json.dumps(self.approved_review))
        self.write(self.review / 'budget-review-receipt.json', json.dumps(self.receipt))
        self.config['reviewSha256'] = self.engine.digest(self.review / 'budget-review.json')
        self.config['reviewReceiptSha256'] = self.engine.digest(self.review / 'budget-review-receipt.json')
        cancelled_setup = {**self.config, 'baseline': {'sequence': 45, 'reserved': 12917987, 'operations': 20, 'stopped': False, 'reason': 'NONE'}, 'sessionId': '049fe3db-998c-497e-9e48-74d16942277e', 'additionalLimitSubunits': 1597460, 'operationLimit': 1, 'services': ['TRANSLATION']}
        self.write(self.cancelled / 'setup.json', json.dumps(cancelled_setup))
        self.write(self.cancelled / 'cancelled.json', json.dumps({'cancelledBeforeLaunch': True, 'grantIssued': False, 'paidRequests': 0}))
        self.write(self.cancelled / 'attempted', 'cancelled before launch')
        self.write(self.cancelled / 'stop-requested', '{}')
        self.config.update(cancelledSetupSha256=self.engine.digest(self.cancelled / 'setup.json'), cancellationSha256=self.engine.digest(self.cancelled / 'cancelled.json'))
        self.save()

    @staticmethod
    def write(path, value):
        path.write_text(value); path.chmod(0o600)

    def save(self):
        self.write(self.child / 'setup.json', json.dumps(self.config))

    @staticmethod
    def process(command, **kwargs):
        return subprocess.CompletedProcess(command, 1 if command[0] == '/usr/sbin/lsof' else 0,
                                           '' if command[0] == '/usr/sbin/lsof' else 'LEDGER_READY_EXPECTED_BASELINE', '')

    def test_keyless_check_keeps_every_parent_file_and_reservation(self):
        paths = [self.parent / 'closed-session.json', self.parent / 'attempted', self.parent / 'operator.properties', self.anchor]
        before = [path.read_bytes() for path in paths]
        with patch.object(self.engine.subprocess, 'run', side_effect=self.process), patch.object(self.engine.getpass, 'getpass') as key:
            self.assertEqual(self.config, self.engine.load_setup()); key.assert_not_called()
        self.assertEqual(before, [path.read_bytes() for path in paths])
        self.assertFalse((self.child / 'attempted').exists()); self.assertFalse((self.child / 'live-session.json').exists())

    def test_public_review_plan_can_be_read_without_private_file_permissions(self):
        self.plan.chmod(0o644)
        with patch.object(self.engine.subprocess, 'run', side_effect=self.process):
            self.assertEqual(self.config, self.engine.load_setup())

    def test_review_plan_symlink_is_rejected_before_ledger_or_key_access(self):
        real = self.root / 'real-plan.json'
        self.plan.rename(real)
        self.plan.symlink_to(real)
        with patch.object(self.engine.subprocess, 'run') as process, patch.object(self.engine.getpass, 'getpass') as key:
            with self.assertRaises(self.engine.shared.Failure): self.engine.load_setup()
            process.assert_not_called(); key.assert_not_called()

    def test_grant_only_allows_two_reviewed_services_with_every_existing_hold_retained(self):
        grant = self.engine.grant(self.config, dt.datetime.now(dt.UTC))
        self.assertNotEqual(self.parent_grant['sessionId'], grant['sessionId'])
        self.assertEqual((15135747, 23), (grant['baselineReservedSubunits'] + grant['sessionLimitSubunits'], grant['baselineOperationCount'] + grant['operationLimit']))
        self.assertEqual(['STORY', 'TRANSLATION'], grant['services']); self.assertLessEqual(len(grant['priceReview']), 240)
        self.assertFalse(self.engine.must_close(self.engine.BASELINE))
        self.assertTrue(self.engine.must_close({**self.engine.BASELINE, 'operations': 23}))
        self.assertTrue(self.engine.must_close({**self.engine.BASELINE, 'reserved': 15135748}))

    def test_active_parent_is_rejected_before_opening_ledger_or_reading_key(self):
        self.write(self.parent / 'live-session.json', '{}')
        with patch.object(self.engine.subprocess, 'run') as process, patch.object(self.engine.getpass, 'getpass') as key:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'PARENT_STILL_ACTIVE'): self.engine.load_setup()
            process.assert_not_called(); key.assert_not_called()

    def test_changed_retained_budget_cannot_become_a_new_baseline(self):
        for text in [self.anchor.read_text().replace('\n47\n13135747\n', '\n49\n13235747\n'),
                     self.anchor.read_text().replace('\n13135747\n', '\n12917987\n')]:
            self.write(self.anchor, text)
            with patch.object(self.engine.subprocess, 'run') as process:
                with self.assertRaisesRegex(self.engine.shared.Failure, 'RETAINED_BUDGET_CHANGED'): self.engine.load_setup()
                process.assert_not_called()

    def test_parent_limit_changes_are_rejected_even_if_config_rehashes_them(self):
        self.write(self.parent / 'closed-session.json', json.dumps({**self.parent_grant, 'operationLimit': 8}))
        self.config['parentClosedSha256'] = self.engine.digest(self.parent / 'closed-session.json'); self.save()
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'PARENT_SCOPE_CHANGED'): self.engine.load_setup()
            process.assert_not_called()

    def test_reusing_parent_id_or_expanding_child_scope_fails_before_ledger(self):
        original = copy.deepcopy(self.config)
        for field, value in [('sessionId', self.parent_grant['sessionId']), ('operationLimit', 3), ('additionalLimitSubunits', 10000000), ('services', ['STORY', 'TRANSLATION', 'NARRATION'])]:
            self.config = copy.deepcopy(original); self.config[field] = value; self.save()
            with self.subTest(field=field), patch.object(self.engine.subprocess, 'run') as process:
                with self.assertRaises(self.engine.shared.Failure): self.engine.load_setup()
                process.assert_not_called()

    def test_changed_operator_hash_fails_without_disclosing_it(self):
        self.write(self.child / 'reused-operator.properties', 'fictional tampering')
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'OPERATOR_CHANGED') as failure: self.engine.load_setup()
            process.assert_not_called(); self.assertNotIn(self.hash, str(failure.exception))

    def test_operator_hash_reuse_needs_no_password_and_never_prints_hash(self):
        output = io.StringIO()
        with patch.object(self.engine.getpass, 'getpass') as prompt, contextlib.redirect_stdout(output):
            self.assertEqual(self.hash, self.engine.read_operator_hash(self.config, {}, 'fictional-unused-key')); prompt.assert_not_called()
        self.assertNotIn(self.hash, output.getvalue())

    def test_used_child_cannot_restart(self):
        self.write(self.child / 'attempted', '{}')
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'SCOPE_USED_NO_RESTART'): self.engine.load_setup()
            process.assert_not_called()


    def test_missing_review_receipt_blocks_before_ledger_or_key_access(self):
        (self.review / 'budget-review-receipt.json').unlink()
        with patch.object(self.engine.subprocess, 'run') as process, patch.object(self.engine.getpass, 'getpass') as key:
            with self.assertRaises(self.engine.shared.Failure): self.engine.load_setup()
            process.assert_not_called(); key.assert_not_called()

    def test_review_cannot_release_reservations_even_if_config_rehashes_receipt(self):
        self.write(self.review / 'budget-review-receipt.json', json.dumps({**self.receipt, 'integrationReservedSubunits': 0}))
        self.config['reviewReceiptSha256'] = self.engine.digest(self.review / 'budget-review-receipt.json'); self.save()
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaises(self.engine.shared.Failure): self.engine.load_setup()
            process.assert_not_called()

    def test_unapproved_review_cannot_become_a_live_scope(self):
        self.write(self.review / 'budget-review.json', json.dumps({**self.approved_review, 'approved': False}))
        self.config['reviewSha256'] = self.engine.digest(self.review / 'budget-review.json'); self.save()
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaises(self.engine.shared.Failure): self.engine.load_setup()
            process.assert_not_called()


    def test_cancelled_continuation_must_stay_sealed_without_any_new_grant(self):
        self.write(self.cancelled / 'live-session.json', '{}')
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'CANCELLED_SCOPE_CHANGED'): self.engine.load_setup()
            process.assert_not_called()

    def test_no_budget_top_up_or_an_oversized_quote_stops_before_key_or_ledger(self):
        for changes in [{'budgetTopUpApproved': False}, {'quotedReservationSubunits': 2000001}, {'maximumNewReservedSubunits': 10000000}, {'ownerAuthorisedMaximumFreshCapSubunits': 1500000}]:
            self.write(self.plan, json.dumps({**self.plan_data, **changes}))
            self.config['planSha256'] = self.engine.digest(self.plan); self.save()
            with self.subTest(changes=changes), patch.object(self.engine.subprocess, 'run') as process, patch.object(self.engine.getpass, 'getpass') as key:
                with self.assertRaisesRegex(self.engine.shared.Failure, 'PLAN_INVALID'): self.engine.load_setup()
                process.assert_not_called(); key.assert_not_called()

    def test_cancelled_session_identity_cannot_be_reused_for_the_fresh_grant(self):
        self.config['sessionId'] = '049fe3db-998c-497e-9e48-74d16942277e'; self.save()
        with patch.object(self.engine.subprocess, 'run') as process:
            with self.assertRaisesRegex(self.engine.shared.Failure, 'PARENT_SCOPE_CHANGED'): self.engine.load_setup()
            process.assert_not_called()


if __name__ == '__main__':
    unittest.main()
