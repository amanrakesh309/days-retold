#!/usr/bin/env python3
"""Owner-terminal launcher for the approved one Hindi translation, maximum 3 integration credits."""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import hashlib

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-one-translation'
spec = importlib.util.spec_from_file_location('days_retold_one_shot', Path(__file__).with_name('run-one-story.py'))
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)
shared.PRIVATE = PRIVATE


def verify_baseline(config, state):
    session = config['session']
    if (state['stopped'] or state['integration'] != session['baselineReservedSubunits']
            or state['operations'] != config['baselineOperationCount'] or state['beta'] or state['demo']):
        raise shared.SetupFailure('The budget changed. Review it instead of resetting or extending this approval.')


def load_setup():
    shared.PRIVATE = PRIVATE
    path = PRIVATE / 'setup.json'
    shared.private_file(path)
    config = json.loads(path.read_text())
    session = config['session']
    if (config['approvedCredits'] != 3 or config['services'] != ['TRANSLATION']
            or session['services'] != ['TRANSLATION'] or session['allowance'] != 'INTEGRATION'
            or session['sessionLimitSubunits'] != 3_000_000 or session['approved'] is not True
            or session['pricesConfirmed'] is not True or not config['reuseOperatorHash']):
        raise shared.SetupFailure('This launcher accepts only the approved one-translation, three-credit setup.')
    if (PRIVATE / 'attempted').exists():
        raise shared.SetupFailure('The approved translation attempt has already been used. Review it before approving more work.')
    if hashlib.sha256(Path(config['jar']).read_bytes()).hexdigest() != config['artifactSha256']:
        raise shared.SetupFailure('The application artifact changed. Reverify it before live work.')
    shared.private_file(PRIVATE / 'operator.properties')
    state = shared.anchor_state(Path(config['anchor']), config['ledgerId'])
    verify_baseline(config, state)
    rate = session['rates']['translation']
    reservation = max(rate['minimumSubunits'], (config['expectedSourceUnits'] * rate['numeratorSubunits'] + rate['denominatorUnits'] - 1) // rate['denominatorUnits'])
    if reservation <= 0 or reservation > session['sessionLimitSubunits']:
        raise shared.SetupFailure('The full translation cannot fit the approved cap. No key or request will be read.')
    command = [config['java'], '-cp', config['ledgerClasspath'], config['ledgerCheckSource'],
               config['databaseBase'], config['anchor'], config['ledgerId'],
               str(session['baselineReservedSubunits']), str(config['baselineOperationCount'])]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode or result.stdout.strip() != 'LEDGER_READY_EXPECTED_BASELINE':
        raise shared.SetupFailure('Existing budget validation failed. Stop the old server before checking; preserve its budget files.')
    return config


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate the prior spending baseline; no key, Spring or provider client.')
    args = parser.parse_args()
    try:
        config = load_setup()
        if args.check:
            print('READY: previous story reservation preserved; one translation, maximum 3 credits; no key read or provider request.')
            return
        shared.run(config)
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except shared.SetupFailure as failure:
        print(str(failure), file=sys.stderr)
        sys.exit(1)
    except (OSError, KeyError, ValueError, ZeroDivisionError):
        print('Translation setup unavailable. Keep the key private and preserve the existing budget.', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
