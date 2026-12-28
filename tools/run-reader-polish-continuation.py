#!/usr/bin/env python3
"""Fresh session for the unused reader-test allowance; never reopens the expired grant."""
import datetime as dt
import hashlib
from pathlib import Path
import re
import types

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-reader-polish-continuation'
PARENT = ROOT / 'runtime/p7-reader-polish-live'
ENGINE_SHA256 = '8d72e4747697c5d00e8ce07ee7b0e76e1aee659d80fa31844beabe98386c4ce7'
HELPER_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'


def load_engine():
    path = ROOT / 'tools/run-reader-polish-live.py'
    source = path.read_bytes()
    if path.is_symlink() or hashlib.sha256(source).hexdigest() != ENGINE_SHA256:
        raise ValueError('READER_CONTINUATION_ENGINE_CHANGED')
    helper = ROOT / 'tools/run-blue-door.py'
    if helper.is_symlink() or hashlib.sha256(helper.read_bytes()).hexdigest() != HELPER_SHA256:
        raise ValueError('READER_CONTINUATION_HELPER_CHANGED')
    engine = types.ModuleType('reader_polish_continuation_engine')
    engine.__file__ = str(path)
    exec(compile(source, str(path), 'exec'), engine.__dict__)
    engine.PRIVATE = PRIVATE
    engine.ORIGIN = 'http://localhost:18157'
    original_load = engine.load_setup
    original_grant = engine.grant

    def parent_check(config):
        engine.shared.private_directory(PARENT)
        if (PARENT / 'live-session.json').exists() or (PARENT / 'live-session.json').is_symlink():
            raise engine.shared.Failure('READER_CONTINUATION_PARENT_STILL_ACTIVE')
        engine.shared.private_file(PARENT / 'attempted')
        parent = engine.shared.read_json(PARENT / 'closed-session.json')
        expected = engine.BASELINE
        if (config.get('parentClosedSha256') != engine.digest(PARENT / 'closed-session.json')
                or config.get('parentSessionId') != parent['sessionId'] or config.get('sessionId') == parent['sessionId']
                or parent.get('approved') is not True or parent.get('pricesConfirmed') is not True
                or parent.get('allowance') != 'INTEGRATION' or parent.get('baselineReservedSubunits') != expected['reserved']
                or parent.get('baselineOperationCount') != expected['operations']
                or parent.get('sessionLimitSubunits') != engine.LIMIT or parent.get('operationLimit') != engine.OPERATIONS
                or parent.get('services') != engine.SERVICES or parent.get('rates') != engine.RATES
                or any(parent.get(field) != config.get(field) for field in ['databaseBase', 'anchor', 'ledgerId'])
                or dt.datetime.fromisoformat(parent['expiresAt']) > dt.datetime.now(dt.UTC)):
            raise engine.shared.Failure('READER_CONTINUATION_PARENT_SCOPE_CHANGED')
        # This continuation is valid only while the original allowance is entirely unused.
        if engine.shared.anchor(config) != expected:
            raise engine.shared.Failure('READER_CONTINUATION_RETAINED_BUDGET_CHANGED')
        if config.get('reuseOperatorHash') is not True:
            raise engine.shared.Failure('READER_CONTINUATION_OPERATOR_REQUIRED')
        for file in [PRIVATE / 'reused-operator.properties', PARENT / 'operator.properties']:
            engine.shared.private_file(file)
            if engine.digest(file) != config.get('operatorHashSha256'):
                raise engine.shared.Failure('READER_CONTINUATION_OPERATOR_CHANGED')

    def load_setup():
        engine.shared.private_directory(PRIVATE)
        config = engine.shared.read_json(PRIVATE / 'setup.json')
        parent_check(config)
        return original_load()

    def grant(config, now):
        result = original_grant(config, now)
        result['priceReview'] = 'Owner-authorised continuation of the unused reader-test allowance: same total 10-credit cap and seven operations. Earlier holds retained; twice public ex-GST rates. No narration or automatic retry.'
        return result

    def reuse_operator(config, _environment, _credential):
        path = PRIVATE / 'reused-operator.properties'
        engine.shared.private_file(path)
        if engine.digest(path) != config.get('operatorHashSha256'):
            raise engine.shared.Failure('READER_CONTINUATION_OPERATOR_CHANGED')
        lines = path.read_text().splitlines()
        if len(lines) != 2 or lines[0] != 'twisted-diary.operator.username=operator' or not lines[1].startswith('twisted-diary.operator.password-hash='):
            raise engine.shared.Failure('READER_CONTINUATION_OPERATOR_INVALID')
        encoded = lines[1].split('=', 1)[1]
        if not re.fullmatch(r'\{bcrypt\}\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}', encoded):
            raise engine.shared.Failure('READER_CONTINUATION_OPERATOR_INVALID')
        print('Reusing your existing temporary operator password; only the API key needs hidden entry.')
        return encoded

    engine.load_setup = load_setup
    engine.grant = grant
    engine.read_operator_hash = reuse_operator
    return engine


if __name__ == '__main__':
    try:
        load_engine().main()
    except (OSError, ValueError):
        raise SystemExit('READER_CONTINUATION_SETUP_UNAVAILABLE: preserve the expired scope; keep the key private.') from None
