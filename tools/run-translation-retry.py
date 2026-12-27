#!/usr/bin/env python3
"""Prepare one separately approved Hindi retry; defaults to blocked, never resets prior spending."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parent.parent
PRIVATE=ROOT/'runtime/p7-translation-retry'
BASELINE_RESERVED_SUBUNITS=2_934_940
BASELINE_OPERATION_COUNT=2
BASELINE_SEQUENCE=4
spec=importlib.util.spec_from_file_location('days_retold_retry_shared',Path(__file__).with_name('run-one-story.py'))
shared=importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)


def review_command(config, action):
    return [config['java'],'-Dloader.main=com.twisteddiary.budget.BudgetReview','-cp',config['jar'],
            'org.springframework.boot.loader.launch.PropertiesLauncher','--'+action+'='+str(PRIVATE/'budget-review.json')]


def load_setup():
    shared.PRIVATE=PRIVATE
    path=PRIVATE/'setup.json';shared.private_file(path)
    config=json.loads(path.read_text())
    if config.get('approved') is not True:
        raise shared.SetupFailure('RETRY_APPROVAL_REQUIRED: no key read, ledger change or provider request. All previous reservations stay retained.')
    session=config['session']
    if (config['approvedCredits']!=3 or config['services']!=['TRANSLATION'] or session['services']!=['TRANSLATION']
            or session['allowance']!='INTEGRATION' or session['sessionLimitSubunits']!=3_000_000
            or session['baselineReservedSubunits']!=BASELINE_RESERVED_SUBUNITS or session['baselineOperationCount']!=BASELINE_OPERATION_COUNT
            or session['operationLimit']!=1 or config['baselineOperationCount']!=BASELINE_OPERATION_COUNT or config['expectedSourceUnits']!=698
            or session['approved'] is not True or session['pricesConfirmed'] is not True or not config['reuseOperatorHash']):
        raise shared.SetupFailure('RETRY_SCOPE_INVALID: this launcher allows only one reviewed translation with at most 3 new integration credits.')
    if (PRIVATE/'attempted').exists() or (PRIVATE/'budget-review-receipt.json').exists():
        raise shared.SetupFailure('RETRY_SCOPE_USED: keep all markers and retained reservations for review; do not restart this scope.')
    if hashlib.sha256(Path(config['jar']).read_bytes()).hexdigest()!=config['artifactSha256']:
        raise shared.SetupFailure('RETRY_ARTIFACT_CHANGED: rebuild and verify before approving a new launch.')
    if session['rates']['translation']!={'numeratorSubunits':4_000_000,'denominatorUnits':1000,'minimumSubunits':0}:
        raise shared.SetupFailure('RETRY_PRICE_REVIEW_REQUIRED: no changed billing assumptions are accepted.')
    shared.private_file(PRIVATE/'operator.properties');shared.private_file(PRIVATE/'budget-review.json')
    review=json.loads((PRIVATE/'budget-review.json').read_text())
    if (review.get('approved') is not True or review.get('decision')!='RETAIN_ALL_RESERVATIONS'
            or review.get('expectedSequence')!=BASELINE_SEQUENCE or review.get('expectedOperations')!=BASELINE_OPERATION_COUNT
            or review.get('integrationReservedSubunits')!=BASELINE_RESERVED_SUBUNITS or review.get('betaReservedSubunits')!=0
            or review.get('demoReservedSubunits')!=0 or review.get('expectedStopReason')!='UNCERTAIN_DEBIT'
            or review.get('ledgerId')!=config['ledgerId'] or review.get('databaseBase')!=config['databaseBase']
            or review.get('anchor')!=config['anchor'] or session['ledgerId']!=config['ledgerId']
            or session['databaseBase']!=config['databaseBase'] or session['anchor']!=config['anchor']):
        raise shared.SetupFailure('BUDGET_REVIEW_APPROVAL_REQUIRED: review and retain the exact stopped ledger before retrying.')
    state=shared.anchor_state(Path(config['anchor']),config['ledgerId'])
    lines=Path(config['anchor']).read_text().splitlines()
    if (lines[2]!=str(BASELINE_SEQUENCE) or lines[8]!='UNCERTAIN_DEBIT' or not state['stopped'] or state['integration']!=BASELINE_RESERVED_SUBUNITS
            or state['operations']!=BASELINE_OPERATION_COUNT or state['beta'] or state['demo']):
        raise shared.SetupFailure('RETRY_BASELINE_CHANGED: preserve the budget and review the changed state.')
    result=subprocess.run(review_command(config,'check'),capture_output=True,text=True)
    if result.returncode or result.stdout.strip()!='BUDGET_REVIEW_METADATA_READY_NO_MUTATION':
        raise shared.SetupFailure('BUDGET_REVIEW_UNAVAILABLE: the private review metadata is not ready; no key or ledger change.')
    return config


def apply_review(config):
    result=subprocess.run(review_command(config,'apply'),capture_output=True,text=True)
    if result.returncode or result.stdout.strip()!='BUDGET_REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS':
        raise shared.SetupFailure('BUDGET_REVIEW_FAILED: preserve the budget and receipt; no provider request was started by this review.')
    state=shared.anchor_state(Path(config['anchor']),config['ledgerId'])
    lines=Path(config['anchor']).read_text().splitlines()
    if (state['stopped'] or state['integration']!=BASELINE_RESERVED_SUBUNITS or state['operations']!=BASELINE_OPERATION_COUNT
            or state['beta'] or state['demo'] or lines[2]!=str(BASELINE_SEQUENCE+1) or lines[8]!='NONE'):
        raise shared.SetupFailure('BUDGET_REVIEW_STATE_CHANGED: stop and inspect; no new server will start.')


def main():
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true',help='Check approval and metadata only; never reads a key or changes a ledger.')
    args=parser.parse_args()
    try:
        config=load_setup()
        if args.check:
            print('RETRY_METADATA_READY: one translation, at most 3 new credits; ledger remains stopped until the approved owner launch. No key read or mutation.')
            return
        listener=subprocess.run(['/usr/sbin/lsof','-nP','-iTCP:8087','-sTCP:LISTEN','-t'],capture_output=True,text=True)
        if listener.stdout.strip():
            raise shared.SetupFailure('RETRY_PORT_IN_USE: stop the existing reader deliberately before launch; no key or ledger change.')
        shared.run(config,before_session=lambda:apply_review(config))
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except shared.SetupFailure as failure:
        print(str(failure),file=sys.stderr);sys.exit(1)
    except Exception:
        print('RETRY_SETUP_UNAVAILABLE: keep credentials private and preserve all spending files and markers.',file=sys.stderr);sys.exit(1)


if __name__=='__main__':
    main()
