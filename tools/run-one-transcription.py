#!/usr/bin/env python3
"""Owner-terminal launcher: one approved Hinglish transcription, maximum 0.5 additional credits."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-one-transcription'
BASELINE_RESERVED = 8_518_940
BASELINE_OPERATIONS = 4
BASELINE_SEQUENCE = 10
LIMIT = 500_000
MAX_MILLISECONDS = 30_000
ARTIFACT_SHA256 = '287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc'
RATE = {'numeratorSubunits': 980_000, 'denominatorUnits': 60_000, 'minimumSubunits': 0}

spec = importlib.util.spec_from_file_location('days_retold_transcription_shared', Path(__file__).with_name('run-one-story.py'))
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)


def require_free_port():
    result = subprocess.run(['/usr/sbin/lsof', '-nP', '-iTCP:8087', '-sTCP:LISTEN', '-t'], capture_output=True, text=True)
    if result.returncode != 1 or result.stdout.strip() or result.stderr.strip():
        raise shared.SetupFailure('Port 8087 is occupied or could not be checked. Stop the old app deliberately before entering a key.')


def verify_baseline(config):
    anchor = Path(config['anchor'])
    shared.private_file(anchor)
    before = anchor.read_bytes()
    state = shared.anchor_state(anchor, config['ledgerId'])
    lines = before.decode('utf-8').splitlines()
    if (state != {'integration': BASELINE_RESERVED, 'beta': 0, 'demo': 0, 'operations': BASELINE_OPERATIONS, 'stopped': False}
            or len(lines) != 9 or lines[2] != str(BASELINE_SEQUENCE) or lines[8] != 'NONE'):
        raise shared.SetupFailure('The preserved budget changed. No reset, refund or continuation is performed by this launcher.')
    command = [config['java'], '-cp', config['ledgerClasspath'], config['ledgerCheckSource'],
               config['databaseBase'], config['anchor'], config['ledgerId'], str(BASELINE_RESERVED), str(BASELINE_OPERATIONS)]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode or result.stdout.strip() != 'LEDGER_READY_EXPECTED_BASELINE' or anchor.read_bytes() != before:
        raise shared.SetupFailure('Existing budget validation failed or changed. Preserve its files and review before continuing.')


def load_setup():
    shared.PRIVATE = PRIVATE
    if PRIVATE.is_symlink() or not PRIVATE.is_dir() or PRIVATE.stat().st_mode & 0o077:
        raise shared.SetupFailure('The transcription setup directory is missing or is not private.')
    path = PRIVATE / 'setup.json'
    shared.private_file(path)
    config = json.loads(path.read_text())
    session = config['session']
    if (config['approved'] is not True or config['approvedCredits'] != 0.5 or config['services'] != ['TRANSCRIPTION']
            or config['baselineOperationCount'] != BASELINE_OPERATIONS or config['maximumClipMilliseconds'] != MAX_MILLISECONDS
            or config['reuseOperatorHash'] is not True or session['approved'] is not True or session['pricesConfirmed'] is not True
            or session['services'] != ['TRANSCRIPTION'] or session['allowance'] != 'INTEGRATION'
            or session['baselineReservedSubunits'] != BASELINE_RESERVED or session['baselineOperationCount'] != BASELINE_OPERATIONS
            or session['sessionLimitSubunits'] != LIMIT or session['operationLimit'] != 1 or session['rates']['transcription'] != RATE
            or any(config[field] != session[field] for field in ['ledgerId', 'databaseBase', 'anchor'])):
        raise shared.SetupFailure('This launcher accepts only the approved one-transcription, 0.5-credit scope and preserved baseline.')
    if any((PRIVATE / name).exists() or (PRIVATE / name).is_symlink() for name in ['attempted', 'closed-session.json', 'live-session.json']):
        raise shared.SetupFailure('TRANSCRIPTION_SCOPE_USED: this scope was already launched or closed. No automatic restart or retry.')
    if config['artifactSha256'] != ARTIFACT_SHA256 or hashlib.sha256(Path(config['jar']).read_bytes()).hexdigest() != ARTIFACT_SHA256:
        raise shared.SetupFailure('The pinned application artifact changed. Reverify before live work.')
    shared.private_file(PRIVATE / 'operator.properties')
    reservation = (MAX_MILLISECONDS * RATE['numeratorSubunits'] + RATE['denominatorUnits'] - 1) // RATE['denominatorUnits']
    if reservation != 490_000 or reservation > LIMIT:
        raise shared.SetupFailure('The maximum recording does not fit the approved cap.')
    require_free_port()
    verify_baseline(config)
    return config


def recheck(config):
    # Recheck after hidden key entry, before creating a grant or starting Spring.
    if load_setup() != config:
        raise shared.SetupFailure('The reviewed setup changed while preparing the session. Nothing was started.')


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate the artifact, preserved ledger and unused scope; no key, grant or server.')
    args = parser.parse_args()
    try:
        config = load_setup()
        if args.check:
            print('TRANSCRIPTION_READY: retain 8.51894 credits; one clip up to 30 seconds; maximum 0.5 additional credit; no key read or provider request.')
            return
        shared.run(config, before_session=lambda: recheck(config))
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except shared.SetupFailure as failure:
        print(str(failure), file=sys.stderr)
        sys.exit(1)
    except (OSError, KeyError, ValueError, TypeError):
        print('Transcription setup unavailable. Keep the key private and preserve the existing budget.', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
