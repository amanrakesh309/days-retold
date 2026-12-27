#!/usr/bin/env python3
"""One approved English Blue Door retry with an explicit reviewed named detail; maximum 0.2 additional credit."""
import hashlib
import json
from pathlib import Path
import sys
from types import ModuleType

ROOT = Path(__file__).resolve().parent.parent
ENGINE_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'
INPUTS_SHA256 = 'e64780fa7ef292aa140007f1d6b1c7e49c39586cac0022e705c3cf199af79702'
ARTIFACT_SHA256 = '57a725acb2e9831d7cf1a4144bc533bd5220c1aee697ca6bc7d7f0fecd091994'
EXPECTED_REQUEST = {
    'excerpt': 'I had three ideas. I chose one and called it the Blue Door.',
    'style': 'fantasy', 'language': 'en-IN',
    'context': {'setting': 'A lantern city where hidden doors appear at dusk.',
                'requiredDetail': {'kind': 'place', 'name': 'Blue Door'}},
}


def load_engine():
    path = ROOT / 'tools/run-blue-door.py'
    payload = path.read_bytes()
    if path.is_symlink() or hashlib.sha256(payload).hexdigest() != ENGINE_SHA256:
        raise ValueError('BLUE_DOOR_CONTRACT_RETRY_ENGINE_CHANGED')
    engine = ModuleType('days_retold_named_detail_blue_door_retry'); engine.__file__ = str(path)
    exec(compile(payload, str(path), 'exec'), engine.__dict__)
    engine.__doc__ = __doc__
    engine.PRIVATE = ROOT / 'runtime/p7-blue-door-contract-retry'
    engine.INPUTS = ROOT / 'docs/progress/P7/blue-door-contract-retry-inputs.json'
    engine.INPUTS_SHA256 = INPUTS_SHA256
    engine.ARTIFACT_SHA256 = ARTIFACT_SHA256
    engine.BASELINE = {'sequence': 20, 'reserved': 9_530_980, 'operations': 9, 'stopped': False, 'reason': 'NONE'}
    engine.LIMIT = 200_000
    engine.BOUNDS = [163_860]
    engine.EXPECTED_RESERVATION_TOTAL = 163_860
    engine.STYLES = ['fantasy']
    engine.REVIEWS = ['Before sending, require the exact reviewed Blue Door place in the outgoing fields. Review the saved scene and proposed Blue Door place/fact; stop if wrong or ungrounded. If valid, confirm once locally and reload: exactly one chapter/fact, original unchanged. No further paid step.']
    engine.SCOPE_DESCRIPTION = 'one English Blue Door named-detail retry on 8088; maximum 0.2 additional integration credit, retaining 9.53098'
    engine.PRICE_REVIEW = 'Owner-approved single English Blue Door named-detail retry, max 0.2 additional integration credit; retain 9.53098; reviewed reservation bound 0.16386; no automatic retry.'
    engine.COMPLETION_MESSAGE = 'BLUE_DOOR_CONTRACT_RETRY_COMPLETE: one reviewed result; grant closed. No second call or remaining four-step stage is permitted.'
    original_check_plan = engine.check_plan

    def check_plan():
        original_check_plan()
        verified = engine.INPUTS.read_bytes()
        if engine.INPUTS.is_symlink() or hashlib.sha256(verified).hexdigest() != engine.INPUTS_SHA256:
            raise engine.Failure('BLUE_DOOR_INPUTS_CHANGED')
        inputs = json.loads(verified, object_pairs_hook=engine.no_duplicates)
        if (inputs.get('reviewedRequest') != EXPECTED_REQUEST
                or inputs.get('entries') != {'first': EXPECTED_REQUEST['excerpt']}
                or inputs.get('world') != EXPECTED_REQUEST['context']['setting']
                or inputs.get('automaticRetries') != 0 or inputs.get('otherServicesIncluded') != []
                or inputs.get('resetOrReplaceOriginal') is not False or inputs.get('oldScopeReusable') is not False):
            raise engine.Failure('BLUE_DOOR_REQUIRED_DETAIL_PLAN_INVALID')

    engine.check_plan = check_plan
    return engine


def main():
    try:
        load_engine().main()
    except (OSError, ValueError, ImportError):
        print('BLUE_DOOR_CONTRACT_RETRY_ENGINE_UNAVAILABLE: preserve the scope and budget; no key or server was started.', file=sys.stderr)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
