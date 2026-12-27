#!/usr/bin/env python3
"""Owner-terminal launcher: one approved fictional checkpoint comedy, maximum 1 additional credit."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/checkpoint-2-story'
BASELINE_RESERVED = 9_122_580
BASELINE_OPERATIONS = 6
BASELINE_SEQUENCE = 14
LIMIT = 1_000_000
EXPECTED_INPUT_BOUND = 3815
OUTPUT_BOUND = 768
INPUT_RATE = {'numeratorSubunits': 20, 'denominatorUnits': 1, 'minimumSubunits': 0}
OUTPUT_RATE = {'numeratorSubunits': 50, 'denominatorUnits': 1, 'minimumSubunits': 0}

spec = importlib.util.spec_from_file_location('days_retold_checkpoint_checks', Path(__file__).with_name('run-one-transcription.py'))
checks = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checks)
# This separately imported module retains the tested nonzero-ledger/port checks.
checks.BASELINE_RESERVED = BASELINE_RESERVED
checks.BASELINE_OPERATIONS = BASELINE_OPERATIONS
checks.BASELINE_SEQUENCE = BASELINE_SEQUENCE
shared = checks.shared
ARTIFACT_SHA256 = checks.ARTIFACT_SHA256


def load_setup():
    shared.PRIVATE = PRIVATE
    if PRIVATE.is_symlink() or not PRIVATE.is_dir() or PRIVATE.stat().st_mode & 0o077:
        raise shared.SetupFailure('The comedy setup directory is missing or is not private.')
    path = PRIVATE / 'setup.json'; shared.private_file(path)
    config = json.loads(path.read_text()); session = config['session']
    if (config['approved'] is not True or config['approvedCredits'] != 1 or config['services'] != ['STORY']
            or config['baselineOperationCount'] != BASELINE_OPERATIONS or config['reuseOperatorHash'] is not True
            or config['storyStyle'] != 'comedy' or config['storyLanguage'] != 'en-IN' or config['storyModel'] != 'sarvam-105b'
            or config['reviewedExcerptCodePoints'] != 100 or config['expectedInputTokenBound'] != EXPECTED_INPUT_BOUND
            or config['billedOutputTokenCap'] != OUTPUT_BOUND or session['approved'] is not True or session['pricesConfirmed'] is not True
            or session['services'] != ['STORY'] or session['allowance'] != 'INTEGRATION'
            or session['baselineReservedSubunits'] != BASELINE_RESERVED or session['baselineOperationCount'] != BASELINE_OPERATIONS
            or session['sessionLimitSubunits'] != LIMIT or session['operationLimit'] != 1
            or session['rates']['storyInput'] != INPUT_RATE or session['rates']['storyOutput'] != OUTPUT_RATE
            or any(config[field] != session[field] for field in ['ledgerId', 'databaseBase', 'anchor'])):
        raise shared.SetupFailure('Only the approved one-fictional-checkpoint-comedy, 1-credit scope and preserved baseline are accepted.')
    if any((PRIVATE / name).exists() or (PRIVATE / name).is_symlink() for name in ['attempted', 'closed-session.json', 'live-session.json']):
        raise shared.SetupFailure('CHECKPOINT_SCOPE_USED: this scope was already launched or closed. No automatic restart or retry.')
    if config['artifactSha256'] != ARTIFACT_SHA256 or hashlib.sha256(Path(config['jar']).read_bytes()).hexdigest() != ARTIFACT_SHA256:
        raise shared.SetupFailure('The pinned application artifact changed. Reverify before live work.')
    shared.private_file(PRIVATE / 'operator.properties')
    reservation = EXPECTED_INPUT_BOUND * INPUT_RATE['numeratorSubunits'] + OUTPUT_BOUND * OUTPUT_RATE['numeratorSubunits']
    if reservation != 114_700 or reservation > LIMIT:
        raise shared.SetupFailure('The reviewed story request does not fit the approved cap.')
    checks.require_free_port()
    checks.verify_baseline(config)
    return config


def recheck(config):
    if load_setup() != config:
        raise shared.SetupFailure('The reviewed setup changed while preparing the session. Nothing was started.')


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate the preserved ledger, pinned artifact and unused scope; no key, grant or server.')
    args = parser.parse_args()
    try:
        config = load_setup()
        if args.check:
            print('CHECKPOINT_READY: retain 9.12258 credits; one fictional English comedy; maximum 1 additional credit; expected reservation 0.1147; no key read or provider request.')
            return
        shared.run(config, before_session=lambda: recheck(config))
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except shared.SetupFailure as failure:
        print(str(failure), file=sys.stderr); sys.exit(1)
    except (OSError, KeyError, ValueError, TypeError):
        print('Checkpoint setup unavailable. Keep the key private and preserve the existing budget.', file=sys.stderr); sys.exit(1)


if __name__ == '__main__':
    main()
