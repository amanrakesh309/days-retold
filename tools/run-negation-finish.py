#!/usr/bin/env python3
"""Fresh owner-terminal final language checks; never restart a cancelled or used scope."""
import hashlib
from pathlib import Path
import re
import types
import uuid

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-negation-finish-live'
PARENT = ROOT / 'runtime/p7-language-final-live'
CANCELLED = ROOT / 'runtime/p7-title-translation-live'
REVIEW = ROOT / 'runtime/p7-title-translation-review'
PLAN = ROOT / 'docs/progress/UX-I/approved-live-inputs.json'
ENGINE_SHA256 = '8d72e4747697c5d00e8ce07ee7b0e76e1aee659d80fa31844beabe98386c4ce7'
HELPER_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'


def load_engine():
    path = ROOT / 'tools/run-reader-polish-live.py'
    source = path.read_bytes()
    helper = ROOT / 'tools/run-blue-door.py'
    if path.is_symlink() or hashlib.sha256(source).hexdigest() != ENGINE_SHA256:
        raise ValueError('NEGATION_FINISH_ENGINE_CHANGED')
    if helper.is_symlink() or hashlib.sha256(helper.read_bytes()).hexdigest() != HELPER_SHA256:
        raise ValueError('NEGATION_FINISH_HELPER_CHANGED')
    display = {
        'Days Retold: five stories, one short transcription, one translation; at most 10 additional integration credits.':
            'Days Retold: one Hindi story and one title/scene translation; at most 2.000000 fresh credits, two operations and three provider requests.',
        'This fresh port leaves the existing apps untouched. Key entry and login do not submit content.':
            'Only the closed reader-test origin on port 18157 is reused. Other apps stay untouched. Key entry and login submit no content.',
        'READER_LIVE_READY: 10 additional integration credits / 7 operations; retained ledger unchanged; no key, grant, client or request.':
            'NEGATION_FINISH_READY: 2.000000 fresh credits / 2 operations / 3 provider requests; retained ledger unchanged; no key, grant, client or request.',
    }
    decoded = source.decode()
    for before, after in display.items():
        if decoded.count(before) != 1:
            raise ValueError('NEGATION_FINISH_ENGINE_CHANGED')
        decoded = decoded.replace(before, after)
    engine = types.ModuleType('negation_finish_live_engine')
    engine.__file__ = str(path)
    exec(compile(decoded, str(path), 'exec'), engine.__dict__)
    engine.PRIVATE, engine.PLAN = PRIVATE, PLAN
    engine.ORIGIN = 'http://localhost:18157'
    engine.BASELINE = {'sequence': 47, 'reserved': 13_135_747, 'operations': 21, 'stopped': False, 'reason': 'NONE'}
    engine.LIMIT, engine.OPERATIONS = 2_000_000, 2
    engine.SERVICES = ['STORY', 'TRANSLATION']
    engine.ARTIFACT_SHA256 = '86163cb349dadb9e725f2d2286d7a853fc7054b3935445469280122f282b99ff'
    original_load, original_grant = engine.load_setup, engine.grant

    def check_plan():
        if PLAN.is_symlink() or not PLAN.is_file():
            raise engine.shared.Failure('NEGATION_FINISH_PLAN_INVALID')
        plan = engine.json.loads(PLAN.read_text())
        calls = plan.get('paidCalls', [])
        quoted = plan.get('quotedReservationSubunits')
        if (plan.get('approved') is not True or plan.get('budgetTopUpApproved') is not True
                or plan.get('fictional') is not True or plan.get('operationLimit') != 2
                or plan.get('retainedRemainderSubunits') != 1_629_700 or plan.get('requestedTopUpSubunits') != 370_300
                or plan.get('ownerAuthorisedMaximumFreshCapSubunits') != 5_000_000
                or plan.get('maximumNewReservedSubunits') != engine.LIMIT
                or plan.get('absoluteReservedCeilingSubunits') != 15_135_747
                or plan.get('originalAbsoluteReservedCeilingSubunits') != 19_694_840
                or plan.get('absoluteOperationCeiling') != 23 or plan.get('maximumProviderRequests') != 3
                or plan.get('executionOrder') != ['TRANSLATION', 'STORY']
                or plan.get('automaticRetries') != 0 or plan.get('repairCalls') != 0 or plan.get('narrationCalls') != 0
                or plan.get('candidateSha256') != engine.ARTIFACT_SHA256
                or type(quoted) is not int or not 0 < quoted <= engine.LIMIT
                or [call.get('service') for call in calls] != engine.SERVICES
                or calls[0].get('excerpt') != 'मैंने प्रस्ताव नहीं भेजा।'
                or calls[0].get('style') != 'fantasy' or calls[0].get('language') != 'hi-IN'
                or calls[0].get('context') != {'setting': 'A city of lanterns at dusk, with doors that open onto unexpected streets.'}
                or calls[0].get('acceptIntoBook') is not False
                or calls[1].get('maximumCharacters') != 800 or calls[1].get('maximumTitleCharacters') != 80
                or calls[1].get('sourceTitleCharacters') != 20 or calls[1].get('sourceSceneCharacters') != 362
                or calls[1].get('translateTitle') is not True or calls[1].get('preserveNames') != ['Kaelen', 'Blue Door']
                or calls[1].get('providerRequests') != 2 or calls[1].get('sourceLanguage') != 'en-IN'
                or calls[1].get('targetLanguage') != 'hi-IN'):
            raise engine.shared.Failure('NEGATION_FINISH_PLAN_INVALID')

    def cancelled_check(config):
        engine.shared.private_directory(CANCELLED)
        for name in ['live-session.json', 'closed-session.json', 'app.jar', 'app-process.json', 'operator.properties']:
            if (CANCELLED / name).exists() or (CANCELLED / name).is_symlink():
                raise engine.shared.Failure('NEGATION_FINISH_CANCELLED_SCOPE_CHANGED')
        for name in ['attempted', 'stop-requested']:
            engine.shared.private_file(CANCELLED / name)
        cancelled = engine.shared.read_json(CANCELLED / 'cancelled.json')
        previous = engine.shared.read_json(CANCELLED / 'setup.json')
        if (engine.digest(CANCELLED / 'cancelled.json') != config.get('cancellationSha256')
                or engine.digest(CANCELLED / 'setup.json') != config.get('cancelledSetupSha256')
                or cancelled.get('cancelledBeforeLaunch') is not True or cancelled.get('grantIssued') is not False
                or type(cancelled.get('paidRequests')) is not int or cancelled['paidRequests'] != 0
                or previous.get('baseline') != {'sequence': 45, 'reserved': 12_917_987, 'operations': 20, 'stopped': False, 'reason': 'NONE'} or previous.get('additionalLimitSubunits') != 1_597_460
                or previous.get('operationLimit') != 1 or previous.get('services') != ['TRANSLATION']
                or any(previous.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])):
            raise engine.shared.Failure('NEGATION_FINISH_CANCELLED_SCOPE_CHANGED')
        return previous.get('sessionId')

    def parent_check(config):
        engine.shared.private_directory(PARENT)
        if (PARENT / 'live-session.json').exists() or (PARENT / 'live-session.json').is_symlink():
            raise engine.shared.Failure('NEGATION_FINISH_PARENT_STILL_ACTIVE')
        engine.shared.private_file(PARENT / 'attempted')
        engine.shared.private_file(PARENT / 'stop-requested')
        parent = engine.shared.read_json(PARENT / 'closed-session.json')
        cancelled_id = cancelled_check(config)
        try:
            fresh_id = str(uuid.UUID(config.get('sessionId', '')))
        except (ValueError, TypeError, AttributeError):
            raise engine.shared.Failure('NEGATION_FINISH_PARENT_SCOPE_CHANGED') from None
        if (config.get('parentClosedSha256') != engine.digest(PARENT / 'closed-session.json')
                or config.get('parentSessionId') != parent.get('sessionId') or fresh_id in [parent.get('sessionId'), cancelled_id]
                or parent.get('approved') is not True or parent.get('pricesConfirmed') is not True
                or parent.get('allowance') != 'INTEGRATION'
                or parent.get('baselineReservedSubunits') != 12_917_987 or parent.get('baselineOperationCount') != 20
                or parent.get('sessionLimitSubunits') != 1_847_460 or parent.get('operationLimit') != 2
                or parent.get('services') != engine.SERVICES or parent.get('rates') != engine.RATES
                or any(parent.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or parent['sessionLimitSubunits'] - (engine.BASELINE['reserved'] - parent['baselineReservedSubunits']) != 1_629_700
                or engine.BASELINE['operations'] - parent['baselineOperationCount'] != 1
                or engine.BASELINE['reserved'] + engine.LIMIT != 15_135_747
                or engine.BASELINE['operations'] + engine.OPERATIONS != 23):
            raise engine.shared.Failure('NEGATION_FINISH_PARENT_SCOPE_CHANGED')
        if engine.shared.anchor(config) != engine.BASELINE:
            raise engine.shared.Failure('NEGATION_FINISH_RETAINED_BUDGET_CHANGED')
        if config.get('reuseOperatorHash') is not True:
            raise engine.shared.Failure('NEGATION_FINISH_OPERATOR_REQUIRED')
        for file in [PRIVATE / 'reused-operator.properties', PARENT / 'operator.properties']:
            engine.shared.private_file(file)
            if engine.digest(file) != config.get('operatorHashSha256'):
                raise engine.shared.Failure('NEGATION_FINISH_OPERATOR_CHANGED')

    def review_check(config):
        engine.shared.private_directory(REVIEW)
        review_path, receipt_path = REVIEW / 'budget-review.json', REVIEW / 'budget-review-receipt.json'
        review, receipt = engine.shared.read_json(review_path), engine.shared.read_json(receipt_path)
        if (config.get('reviewSha256') != engine.digest(review_path)
                or config.get('reviewReceiptSha256') != engine.digest(receipt_path) or review.get('approved') is not True
                or review.get('decision') != 'RETAIN_ALL_RESERVATIONS'
                or review.get('expectedSequence') != 44 or review.get('expectedOperations') != 20
                or review.get('integrationReservedSubunits') != 12_917_987
                or review.get('betaReservedSubunits') != 0 or review.get('demoReservedSubunits') != 0
                or review.get('expectedStopReason') != 'UNCERTAIN_DEBIT'
                or any(review.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or receipt.get('status') != 'REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS'
                or receipt.get('expectedPreviousSequence') != 44 or receipt.get('nextSequence') != 45
                or receipt.get('operationCount') != 20 or receipt.get('integrationReservedSubunits') != 12_917_987
                or type(receipt.get('paidRequests')) is not int or receipt['paidRequests'] != 0):
            raise engine.shared.Failure('NEGATION_FINISH_RETAINED_REVIEW_REQUIRED')

    def load_setup():
        engine.shared.private_directory(PRIVATE)
        for name in ['attempted', 'live-session.json', 'closed-session.json', 'operator.properties', 'app.jar', 'stop-requested']:
            if (PRIVATE / name).exists() or (PRIVATE / name).is_symlink():
                raise engine.shared.Failure('READER_LIVE_SCOPE_USED_NO_RESTART')
        check_plan()
        config = engine.shared.read_json(PRIVATE / 'setup.json')
        parent_check(config)
        review_check(config)
        return original_load()

    def grant(config, now):
        result = original_grant(config, now)
        result['priceReview'] = 'Owner allowed up to 5 credits; enforce 2.000000 for 2 checks: Hindi past meaning and full title/scene translation. Retain all holds. Twice public rates; no narration, repair or automatic retry.'
        return result

    def reuse_operator(config, _environment, _credential):
        file = PRIVATE / 'reused-operator.properties'
        engine.shared.private_file(file)
        if engine.digest(file) != config.get('operatorHashSha256'):
            raise engine.shared.Failure('NEGATION_FINISH_OPERATOR_CHANGED')
        lines = file.read_text().splitlines()
        if len(lines) != 2 or lines[0] != 'twisted-diary.operator.username=operator' or not lines[1].startswith('twisted-diary.operator.password-hash='):
            raise engine.shared.Failure('NEGATION_FINISH_OPERATOR_INVALID')
        encoded = lines[1].split('=', 1)[1]
        if not re.fullmatch(r'\{bcrypt\}\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}', encoded):
            raise engine.shared.Failure('NEGATION_FINISH_OPERATOR_INVALID')
        print('Reusing your existing temporary operator password; only the API key needs hidden entry.')
        return encoded

    engine.check_plan, engine.load_setup = check_plan, load_setup
    engine.grant, engine.read_operator_hash = grant, reuse_operator
    return engine


if __name__ == '__main__':
    try:
        load_engine().main()
    except (OSError, ValueError):
        raise SystemExit('NEGATION_FINISH_SETUP_UNAVAILABLE: preserve earlier scopes and keep the key private.') from None
