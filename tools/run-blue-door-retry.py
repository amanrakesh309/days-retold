#!/usr/bin/env python3
"""One reviewed English Blue Door fantasy retry, maximum 0.2 additional integration credit."""
import hashlib
from pathlib import Path
import sys
from types import ModuleType

ROOT = Path(__file__).resolve().parent.parent
ENGINE_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'
INPUTS_SHA256 = 'b3a2d55b13a8f19c201c16b09c4061b890eb8219657b6b5f49df5699a2e4eb8e'
ARTIFACT_SHA256 = '9a657e3bc341c9c9839be517a93545b529922890a601b4360ad10cdbd8e8bf64'


def load_engine():
    path = ROOT / 'tools/run-blue-door.py'
    payload = path.read_bytes()
    if path.is_symlink() or hashlib.sha256(payload).hexdigest() != ENGINE_SHA256:
        raise ValueError('BLUE_DOOR_RETRY_ENGINE_CHANGED')
    engine = ModuleType('days_retold_single_blue_door_retry'); engine.__file__ = str(path)
    exec(compile(payload, str(path), 'exec'), engine.__dict__)
    engine.__doc__ = __doc__
    engine.PRIVATE = ROOT / 'runtime/p7-blue-door-retry'
    engine.INPUTS = ROOT / 'docs/progress/P7/blue-door-retry-inputs.json'
    engine.INPUTS_SHA256 = INPUTS_SHA256
    engine.ARTIFACT_SHA256 = ARTIFACT_SHA256
    engine.BASELINE = {'sequence': 18, 'reserved': 9_376_800, 'operations': 8, 'stopped': False, 'reason': 'NONE'}
    engine.LIMIT = 200_000
    engine.BOUNDS = [154_180]
    engine.EXPECTED_RESERVATION_TOTAL = 154_180
    engine.STYLES = ['fantasy']
    engine.REVIEWS = ['Verify the saved replacement and exact named Blue Door place/fact. Stop if absent, wrong or ungrounded. If valid, confirm once locally and reload: exactly one chapter with that approved fact; original unchanged. No further paid step.']
    engine.SCOPE_DESCRIPTION = 'one English Blue Door fantasy retry on 8088; maximum 0.2 additional integration credit, retaining 9.37680'
    engine.PRICE_REVIEW = 'Owner-approved single English Blue Door retry, max 0.2 additional integration credit; retain 9.37680; reviewed reservation bound 0.15418; no automatic retry.'
    engine.COMPLETION_MESSAGE = 'BLUE_DOOR_SINGLE_RETRY_COMPLETE: one reviewed result; grant closed. No second call or remaining four-step stage is permitted.'
    return engine


def main():
    try:
        load_engine().main()
    except (OSError, ValueError, ImportError):
        print('BLUE_DOOR_RETRY_ENGINE_UNAVAILABLE: preserve the scope and budget; no key or server was started.', file=sys.stderr)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
