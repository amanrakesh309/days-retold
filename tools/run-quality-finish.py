#!/usr/bin/env python3
"""Owner-terminal launch for the last two approved reader checks; no old grant is reopened."""
import hashlib
from pathlib import Path
import re
import types
import uuid

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-quality-finish'
PARENT = ROOT / 'runtime/p7-reader-polish-continuation'
PLAN = ROOT / 'docs/progress/UX-D/live-finish-inputs.json'
ENGINE_SHA256 = '8d72e4747697c5d00e8ce07ee7b0e76e1aee659d80fa31844beabe98386c4ce7'
HELPER_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'


def load_engine():
    path = ROOT / 'tools/run-reader-polish-live.py'
    source = path.read_bytes()
    helper = ROOT / 'tools/run-blue-door.py'
    if path.is_symlink() or hashlib.sha256(source).hexdigest() != ENGINE_SHA256:
        raise ValueError('QUALITY_FINISH_ENGINE_CHANGED')
    if helper.is_symlink() or hashlib.sha256(helper.read_bytes()).hexdigest() != HELPER_SHA256:
        raise ValueError('QUALITY_FINISH_HELPER_CHANGED')
    # Reuse the pinned launch/close machinery, replacing only its three display strings.
    display = {
        'Days Retold: five stories, one short transcription, one translation; at most 10 additional integration credits.':
            'Days Retold: one Hindi story and one Hindi translation; only the two remaining approved operations.',
        'This fresh port leaves the existing apps untouched. Key entry and login do not submit content.':
            'This replaces only the closed reader-test app on port 18157. Key entry and login do not submit content.',
        'READER_LIVE_READY: 10 additional integration credits / 7 operations; retained ledger unchanged; no key, grant, client or request.':
            'QUALITY_FINISH_READY: 2 remaining operations; original total ceilings unchanged; no key, grant, client or request.',
    }
    decoded = source.decode()
    for before, after in display.items():
        if decoded.count(before) != 1:
            raise ValueError('QUALITY_FINISH_ENGINE_CHANGED')
        decoded = decoded.replace(before, after)
    engine = types.ModuleType('quality_finish_engine')
    engine.__file__ = str(path)
    exec(compile(decoded, str(path), 'exec'), engine.__dict__)
    engine.PRIVATE, engine.PLAN = PRIVATE, PLAN
    engine.ORIGIN = 'http://localhost:18157'
    engine.BASELINE = {'sequence': 32, 'reserved': 10_697_307, 'operations': 15, 'stopped': False, 'reason': 'NONE'}
    engine.LIMIT, engine.OPERATIONS = 8_997_533, 2
    engine.SERVICES = ['STORY', 'TRANSLATION']
    engine.ARTIFACT_SHA256 = '21629dde58b27327890ee0f2c6cb6ecdea2e57ae8e87f6a8baa6d07caa230277'
    original_load, original_grant = engine.load_setup, engine.grant

    def check_plan():
        plan = engine.json.loads(PLAN.read_text())
        calls = plan.get('paidCalls', [])
        if (plan.get('fictional') is not True or plan.get('operationLimit') != 2
                or plan.get('remainingIntegrationSubunits') != 8_997_533
                or plan.get('absoluteReservedCeilingSubunits') != 19_694_840
                or plan.get('absoluteOperationCeiling') != 17 or plan.get('automaticRetries') != 0
                or plan.get('narrationCalls') != 0 or [call.get('service') for call in calls] != engine.SERVICES
                or calls[0].get('excerpt') != 'मैंने प्रस्ताव नहीं भेजा।'
                or calls[0].get('style') != 'fantasy' or calls[0].get('language') != 'hi-IN'
                or calls[0].get('context') != {'setting': 'A city of lanterns at dusk, with doors that open onto unexpected streets.'}
                or calls[0].get('acceptIntoBook') is not False or calls[1].get('maximumCharacters') != 800
                or calls[1].get('sourceLanguage') != 'en-IN' or calls[1].get('targetLanguage') != 'hi-IN'):
            raise engine.shared.Failure('QUALITY_FINISH_PLAN_INVALID')

    def parent_check(config):
        engine.shared.private_directory(PARENT)
        active = PARENT / 'live-session.json'
        if active.exists() or active.is_symlink():
            raise engine.shared.Failure('QUALITY_FINISH_PARENT_STILL_ACTIVE')
        engine.shared.private_file(PARENT / 'attempted')
        parent = engine.shared.read_json(PARENT / 'closed-session.json')
        try:
            fresh_id = str(uuid.UUID(config.get('sessionId', '')))
        except (ValueError, TypeError, AttributeError):
            raise engine.shared.Failure('QUALITY_FINISH_PARENT_SCOPE_CHANGED') from None
        if (config.get('parentClosedSha256') != engine.digest(PARENT / 'closed-session.json')
                or config.get('parentSessionId') != parent.get('sessionId') or fresh_id == parent.get('sessionId')
                or parent.get('approved') is not True or parent.get('pricesConfirmed') is not True
                or parent.get('allowance') != 'INTEGRATION'
                or parent.get('baselineReservedSubunits') != 9_694_840 or parent.get('baselineOperationCount') != 10
                or parent.get('sessionLimitSubunits') != 10_000_000 or parent.get('operationLimit') != 7
                or parent.get('services') != ['STORY', 'TRANSCRIPTION', 'TRANSLATION'] or parent.get('rates') != engine.RATES
                or any(parent.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or engine.BASELINE['reserved'] + engine.LIMIT != 19_694_840
                or engine.BASELINE['operations'] + engine.OPERATIONS != 17):
            raise engine.shared.Failure('QUALITY_FINISH_PARENT_SCOPE_CHANGED')
        if engine.shared.anchor(config) != engine.BASELINE:
            raise engine.shared.Failure('QUALITY_FINISH_RETAINED_BUDGET_CHANGED')
        if config.get('reuseOperatorHash') is not True:
            raise engine.shared.Failure('QUALITY_FINISH_OPERATOR_REQUIRED')
        for file in [PRIVATE / 'reused-operator.properties', PARENT / 'operator.properties']:
            engine.shared.private_file(file)
            if engine.digest(file) != config.get('operatorHashSha256'):
                raise engine.shared.Failure('QUALITY_FINISH_OPERATOR_CHANGED')

    def load_setup():
        engine.shared.private_directory(PRIVATE)
        config = engine.shared.read_json(PRIVATE / 'setup.json')
        parent_check(config)
        return original_load()

    def grant(config, now):
        result = original_grant(config, now)
        result['priceReview'] = 'Final two owner-approved reader checks. Retain all holds; original total cap 10 credits/7 operations. Only Hindi story and translation. Twice public ex-GST rates; no narration, repair or retry.'
        return result

    def reuse_operator(config, _environment, _credential):
        path = PRIVATE / 'reused-operator.properties'
        engine.shared.private_file(path)
        if engine.digest(path) != config.get('operatorHashSha256'):
            raise engine.shared.Failure('QUALITY_FINISH_OPERATOR_CHANGED')
        lines = path.read_text().splitlines()
        if len(lines) != 2 or lines[0] != 'twisted-diary.operator.username=operator' or not lines[1].startswith('twisted-diary.operator.password-hash='):
            raise engine.shared.Failure('QUALITY_FINISH_OPERATOR_INVALID')
        encoded = lines[1].split('=', 1)[1]
        if not re.fullmatch(r'\{bcrypt\}\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}', encoded):
            raise engine.shared.Failure('QUALITY_FINISH_OPERATOR_INVALID')
        print('Reusing your existing temporary operator password; only the API key needs hidden entry.')
        return encoded

    engine.check_plan, engine.load_setup = check_plan, load_setup
    engine.grant, engine.read_operator_hash = grant, reuse_operator
    return engine


if __name__ == '__main__':
    try:
        load_engine().main()
    except (OSError, ValueError):
        raise SystemExit('QUALITY_FINISH_SETUP_UNAVAILABLE: preserve closed grants; keep the key private.') from None
