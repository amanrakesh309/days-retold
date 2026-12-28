#!/usr/bin/env python3
"""Owner-terminal rerun of Hindi generation and title+scene translation; closed scopes stay closed."""
import hashlib
from pathlib import Path
import re
import types
import uuid

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-request-compat-live'
PARENT = ROOT / 'runtime/p7-title-schema-live'
PLAN = ROOT / 'docs/progress/UX-G/approved-live-inputs.json'
REVIEW = ROOT / 'runtime/p7-request-compat-review'
ENGINE_SHA256 = '8d72e4747697c5d00e8ce07ee7b0e76e1aee659d80fa31844beabe98386c4ce7'
HELPER_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'


def load_engine():
    path = ROOT / 'tools/run-reader-polish-live.py'
    source = path.read_bytes()
    helper = ROOT / 'tools/run-blue-door.py'
    if path.is_symlink() or hashlib.sha256(source).hexdigest() != ENGINE_SHA256:
        raise ValueError('REQUEST_COMPAT_ENGINE_CHANGED')
    if helper.is_symlink() or hashlib.sha256(helper.read_bytes()).hexdigest() != HELPER_SHA256:
        raise ValueError('REQUEST_COMPAT_HELPER_CHANGED')
    # Reuse the pinned launch/close machinery, replacing only its three display strings.
    display = {
        'Days Retold: five stories, one short transcription, one translation; at most 10 additional integration credits.':
            'Days Retold: Hindi story plus title-and-scene translation; at most 1.802900 remaining credits, two operations and three provider requests.',
        'This fresh port leaves the existing apps untouched. Key entry and login do not submit content.':
            'This replaces only the closed reader-test app on port 18157. Key entry and login do not submit content.',
        'READER_LIVE_READY: 10 additional integration credits / 7 operations; retained ledger unchanged; no key, grant, client or request.':
            'REQUEST_COMPAT_READY: 1.802900 remaining credits / 2 operations / 3 provider requests; all earlier holds retained; no key, grant, client or request.',
    }
    decoded = source.decode()
    for before, after in display.items():
        if decoded.count(before) != 1:
            raise ValueError('REQUEST_COMPAT_ENGINE_CHANGED')
        decoded = decoded.replace(before, after)
    engine = types.ModuleType('request_compat_live_engine')
    engine.__file__ = str(path)
    exec(compile(decoded, str(path), 'exec'), engine.__dict__)
    engine.PRIVATE, engine.PLAN = PRIVATE, PLAN
    engine.ORIGIN = 'http://localhost:18157'
    engine.BASELINE = {'sequence': 42, 'reserved': 12_712_547, 'operations': 19, 'stopped': False, 'reason': 'NONE'}
    engine.LIMIT, engine.OPERATIONS = 1_802_900, 2
    engine.SERVICES = ['STORY', 'TRANSLATION']
    engine.ARTIFACT_SHA256 = '1390aaba1abe59e666a698058f5797c010c5058130d227db36077bf9dc0221a7'
    original_load, original_grant = engine.load_setup, engine.grant

    def check_plan():
        plan = engine.json.loads(PLAN.read_text())
        calls = plan.get('paidCalls', [])
        if (plan.get('approved') is not True or plan.get('fictional') is not True or plan.get('operationLimit') != 2
                or plan.get('maximumNewReservedSubunits') != 1_802_900
                or plan.get('absoluteReservedCeilingSubunits') != 14_515_447
                or plan.get('originalAbsoluteReservedCeilingSubunits') != 19_694_840
                or plan.get('absoluteOperationCeiling') != 21 or plan.get('automaticRetries') != 0
                or plan.get('narrationCalls') != 0 or plan.get('maximumProviderRequests') != 3 or [call.get('service') for call in calls] != engine.SERVICES
                or calls[0].get('excerpt') != 'मैंने प्रस्ताव नहीं भेजा।'
                or calls[0].get('style') != 'fantasy' or calls[0].get('language') != 'hi-IN'
                or calls[0].get('context') != {'setting': 'A city of lanterns at dusk, with doors that open onto unexpected streets.'}
                or calls[0].get('acceptIntoBook') is not False or calls[1].get('maximumCharacters') != 800
                or calls[1].get('maximumTitleCharacters') != 80 or calls[1].get('translateTitle') is not True
                or calls[1].get('preserveNames') != ['Kaelen', 'Blue Door'] or calls[1].get('providerRequests') != 2
                or calls[1].get('sourceLanguage') != 'en-IN' or calls[1].get('targetLanguage') != 'hi-IN'):
            raise engine.shared.Failure('REQUEST_COMPAT_PLAN_INVALID')

    def parent_check(config):
        engine.shared.private_directory(PARENT)
        active = PARENT / 'live-session.json'
        if active.exists() or active.is_symlink():
            raise engine.shared.Failure('REQUEST_COMPAT_PARENT_STILL_ACTIVE')
        engine.shared.private_file(PARENT / 'attempted')
        parent = engine.shared.read_json(PARENT / 'closed-session.json')
        try:
            fresh_id = str(uuid.UUID(config.get('sessionId', '')))
        except (ValueError, TypeError, AttributeError):
            raise engine.shared.Failure('REQUEST_COMPAT_PARENT_SCOPE_CHANGED') from None
        if (config.get('parentClosedSha256') != engine.digest(PARENT / 'closed-session.json')
                or config.get('parentSessionId') != parent.get('sessionId') or fresh_id == parent.get('sessionId')
                or parent.get('approved') is not True or parent.get('pricesConfirmed') is not True
                or parent.get('allowance') != 'INTEGRATION'
                or parent.get('baselineReservedSubunits') != 12_515_447 or parent.get('baselineOperationCount') != 18
                or parent.get('sessionLimitSubunits') != 2_000_000 or parent.get('operationLimit') != 2
                or parent.get('services') != ['STORY', 'TRANSLATION'] or parent.get('rates') != engine.RATES
                or any(parent.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or engine.BASELINE['reserved'] + engine.LIMIT != 14_515_447
                or engine.BASELINE['operations'] + engine.OPERATIONS != 21):
            raise engine.shared.Failure('REQUEST_COMPAT_PARENT_SCOPE_CHANGED')
        if engine.shared.anchor(config) != engine.BASELINE:
            raise engine.shared.Failure('REQUEST_COMPAT_RETAINED_BUDGET_CHANGED')
        if config.get('reuseOperatorHash') is not True:
            raise engine.shared.Failure('REQUEST_COMPAT_OPERATOR_REQUIRED')
        for file in [PRIVATE / 'reused-operator.properties', PARENT / 'operator.properties']:
            engine.shared.private_file(file)
            if engine.digest(file) != config.get('operatorHashSha256'):
                raise engine.shared.Failure('REQUEST_COMPAT_OPERATOR_CHANGED')

    def review_check(config):
        engine.shared.private_directory(REVIEW)
        review_path, receipt_path = REVIEW / 'budget-review.json', REVIEW / 'budget-review-receipt.json'
        review, receipt = engine.shared.read_json(review_path), engine.shared.read_json(receipt_path)
        if (config.get('reviewSha256') != engine.digest(review_path)
                or config.get('reviewReceiptSha256') != engine.digest(receipt_path)
                or review.get('approved') is not True
                or review.get('decision') != 'RETAIN_ALL_RESERVATIONS'
                or review.get('expectedSequence') != 41 or review.get('expectedOperations') != 19
                or review.get('integrationReservedSubunits') != 12_712_547
                or review.get('betaReservedSubunits') != 0 or review.get('demoReservedSubunits') != 0
                or review.get('expectedStopReason') != 'UNCERTAIN_DEBIT'
                or any(review.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or receipt.get('status') != 'REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS'
                or receipt.get('expectedPreviousSequence') != 41 or receipt.get('nextSequence') != 42
                or receipt.get('operationCount') != 19 or receipt.get('integrationReservedSubunits') != 12_712_547
                or type(receipt.get('paidRequests')) is not int or receipt.get('paidRequests') != 0):
            raise engine.shared.Failure('REQUEST_COMPAT_RETAINED_REVIEW_REQUIRED')
        # This proves the completed resume. Never reapply the review or release a hold.

    def load_setup():
        engine.shared.private_directory(PRIVATE)
        config = engine.shared.read_json(PRIVATE / 'setup.json')
        parent_check(config)
        review_check(config)
        return original_load()

    def grant(config, now):
        result = original_grant(config, now)
        result['priceReview'] = 'Owner approved using the 1.802900-credit remainder: 2 operations and 3 provider requests for Hindi story and title/scene translation. Retain every hold. Twice public ex-GST rates; no narration, repair or automatic retry.'
        return result

    def reuse_operator(config, _environment, _credential):
        path = PRIVATE / 'reused-operator.properties'
        engine.shared.private_file(path)
        if engine.digest(path) != config.get('operatorHashSha256'):
            raise engine.shared.Failure('REQUEST_COMPAT_OPERATOR_CHANGED')
        lines = path.read_text().splitlines()
        if len(lines) != 2 or lines[0] != 'twisted-diary.operator.username=operator' or not lines[1].startswith('twisted-diary.operator.password-hash='):
            raise engine.shared.Failure('REQUEST_COMPAT_OPERATOR_INVALID')
        encoded = lines[1].split('=', 1)[1]
        if not re.fullmatch(r'\{bcrypt\}\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}', encoded):
            raise engine.shared.Failure('REQUEST_COMPAT_OPERATOR_INVALID')
        print('Reusing your existing temporary operator password; only the API key needs hidden entry.')
        return encoded

    engine.check_plan, engine.load_setup = check_plan, load_setup
    engine.grant, engine.read_operator_hash = grant, reuse_operator
    return engine


if __name__ == '__main__':
    try:
        load_engine().main()
    except (OSError, ValueError):
        raise SystemExit('REQUEST_COMPAT_SETUP_UNAVAILABLE: preserve closed grants; keep the key private.') from None
