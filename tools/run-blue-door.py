#!/usr/bin/env python3
"""Four reviewed Blue Door stages. Default launch requires separate explicit live approval."""
import argparse
import datetime as dt
import getpass
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import time
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-blue-door'
INPUTS = ROOT / 'docs/progress/P7/blue-door-inputs.json'
INPUTS_SHA256 = 'ca4b310c3ec68701734f5c2e7d77612a785a5c7bb69a887a161c7a37a168bae4'
ARTIFACT_SHA256 = '287738837ac9118ec6168e1821fcf66a95196cfe56e28e7cc450e45a8053d2bc'
PORT = 8088
ORIGIN = 'http://127.0.0.1:8088'
BASELINE = {'sequence': 16, 'reserved': 9_237_280, 'operations': 7, 'stopped': False, 'reason': 'NONE'}
LIMIT = 1_000_000
BOUNDS = [139_520, 343_020, 343_200, 113_800]
EXPECTED_RESERVATION_TOTAL = 939_540
STYLES = ['fantasy', 'fantasy', 'fantasy', 'comedy']
SCOPE_DESCRIPTION = 'four reviewed stages on 8088; one shared 1-credit cap'
PRICE_REVIEW = 'Explicitly approved Blue Door stage; one operation under a shared non-replenishing 1-credit scope.'
COMPLETION_MESSAGE = 'BLUE_DOOR_FOUR_STAGES_COMPLETE: grants closed; local rollback checks require no credits. No fifth call is permitted.'
REVIEWS = [
    'Review the Blue Door recurring fact, then accept chapter 1 and verify saved memory.',
    'Leave the tower preview unaccepted; verify exactly one chapter and no tower in approved memory.',
    'Review/accept the continuation; verify exactly two chapters after repeated confirmation and reload.',
    'Verify saved comedy, then cancel/confirm the fictional first-source correction; reload and verify zero chapters, three originals, world and third-entry comedy preserved.',
]
RATES = {'storyInput': {'numeratorSubunits': 20, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'storyOutput': {'numeratorSubunits': 50, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'transcription': {'numeratorSubunits': 980000, 'denominatorUnits': 60000, 'minimumSubunits': 0},
         'translation': {'numeratorSubunits': 4000000, 'denominatorUnits': 1000, 'minimumSubunits': 0}}
STATES = {'preparing', 'waiting', 'in_flight', 'awaiting_review', 'reviewed', 'complete', 'stopped'}


def stage_numbers():
    return range(1, len(BOUNDS) + 1)


class Failure(Exception):
    pass


def private_file(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_mode & 0o077:
        raise Failure('BLUE_DOOR_PRIVATE_FILE_REQUIRED')


def private_directory(path):
    if path.is_symlink() or not path.is_dir() or path.stat().st_mode & 0o077:
        raise Failure('BLUE_DOOR_PRIVATE_DIRECTORY_REQUIRED')


def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise Failure('BLUE_DOOR_DUPLICATE_METADATA')
        result[key] = value
    return result


def read_json(path):
    private_directory(path.parent)
    private_file(path)
    if path.stat().st_size > 65536:
        raise Failure('BLUE_DOOR_METADATA_TOO_LARGE')
    return json.loads(path.read_text(), object_pairs_hook=no_duplicates)


def sync_directory(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def write_json(path, value, exclusive=False):
    private_directory(path.parent)
    payload = (json.dumps(value, indent=2) + '\n').encode()
    temporary = path if exclusive else path.with_name(path.name + '.' + uuid.uuid4().hex + '.tmp')
    fd = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, 'wb') as file:
            file.write(payload); file.flush(); os.fsync(file.fileno())
        if not exclusive:
            if path.is_symlink():
                raise Failure('BLUE_DOOR_UNSAFE_METADATA')
            os.replace(temporary, path)
        sync_directory(path.parent)
    finally:
        if not exclusive and temporary.exists():
            temporary.unlink()


def anchor(config):
    path = Path(config['anchor']); private_file(path)
    lines = path.read_text().splitlines()
    if len(lines) != 9 or lines[:2] != ['days-retold-budget-v1', config['ledgerId']]:
        raise Failure('BLUE_DOOR_ANCHOR_INVALID')
    values = list(map(int, lines[2:7]))
    if (min(values) < 0 or values[2:4] != [0, 0] or lines[7] not in ['true', 'false']
            or lines[8] not in ['NONE', 'PAYMENT_REQUIRED', 'UNCERTAIN_DEBIT', 'OPERATOR_REVIEW']):
        raise Failure('BLUE_DOOR_ANCHOR_INVALID')
    return {'sequence': values[0], 'reserved': values[1], 'operations': values[4],
            'stopped': lines[7] == 'true', 'reason': lines[8]}


def free_port():
    r = subprocess.run(['/usr/sbin/lsof', '-nP', f'-iTCP:{PORT}', '-sTCP:LISTEN', '-t'], capture_output=True, text=True)
    if r.returncode != 1 or r.stdout.strip() or r.stderr.strip():
        raise Failure('BLUE_DOOR_PORT_NOT_FREE')


def check_ledger(config, expected):
    # Compare the exact anchor before opening H2. Never resume, provision or reset.
    if anchor(config) != expected:
        raise Failure('BLUE_DOOR_BASELINE_CHANGED')
    free_port()
    command = [config['java'], '-cp', config['ledgerClasspath'], config['ledgerCheckSource'],
               config['databaseBase'], config['anchor'], config['ledgerId'], str(expected['reserved']), str(expected['operations'])]
    r = subprocess.run(command, capture_output=True, text=True)
    if r.returncode or r.stdout.strip() != 'LEDGER_READY_EXPECTED_BASELINE' or anchor(config) != expected:
        raise Failure('BLUE_DOOR_LEDGER_NOT_READY')


def check_plan():
    if INPUTS.is_symlink() or not INPUTS.is_file() or hashlib.sha256(INPUTS.read_bytes()).hexdigest() != INPUTS_SHA256:
        raise Failure('BLUE_DOOR_INPUTS_CHANGED')
    inputs = json.loads(INPUTS.read_text())
    if not inputs['fictional'] or [c['style'] for c in inputs['paidCalls']] != STYLES or inputs['outputLanguage'] != 'en-IN':
        raise Failure('BLUE_DOOR_PLAN_INVALID')
    if (not BOUNDS or len(BOUNDS) != len(STYLES) or len(BOUNDS) != len(REVIEWS)
            or sum(BOUNDS) != EXPECTED_RESERVATION_TOTAL or sum(BOUNDS) > LIMIT):
        raise Failure('BLUE_DOOR_PLAN_EXCEEDS_CAP')


def config_hash():
    private_file(PRIVATE / 'setup.json')
    return hashlib.sha256((PRIVATE / 'setup.json').read_bytes()).hexdigest()


def require_approval(config):
    if config.get('approved') is not True or config.get('pricesConfirmed') is not True:
        raise Failure('BLUE_DOOR_LIVE_APPROVAL_REQUIRED')


def check_artifact(config):
    check_plan()
    path = Path(config['jar'])
    if path.is_symlink() or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != ARTIFACT_SHA256:
        raise Failure('BLUE_DOOR_ARTIFACT_CHANGED')
    private_file(PRIVATE / 'operator.properties')


def pin_artifact(config):
    check_artifact(config)
    payload = Path(config['jar']).read_bytes()
    if hashlib.sha256(payload).hexdigest() != ARTIFACT_SHA256:
        raise Failure('BLUE_DOOR_ARTIFACT_CHANGED')
    fd = os.open(PRIVATE / 'app.jar', os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o400)
    with os.fdopen(fd, 'wb') as file:
        file.write(payload); file.flush(); os.fsync(file.fileno())
    sync_directory(PRIVATE)
    check_pinned_artifact(config)


def check_pinned_artifact(config):
    check_artifact(config)
    path = PRIVATE / 'app.jar'; private_file(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARTIFACT_SHA256:
        raise Failure('BLUE_DOOR_PINNED_ARTIFACT_CHANGED')


def load_setup(require_approval=False):
    private_directory(PRIVATE)
    config = read_json(PRIVATE / 'setup.json')
    # This refusal precedes keys, marker/grant writes, processes, HTTP and ledger access.
    if require_approval and (config.get('approved') is not True or config.get('pricesConfirmed') is not True):
        raise Failure('BLUE_DOOR_LIVE_APPROVAL_REQUIRED')
    if (type(config['approved']) is not bool or type(config['pricesConfirmed']) is not bool
            or config['baseline'] != BASELINE or any(type(config['baseline'][k]) is not int for k in ['sequence', 'reserved', 'operations'])
            or type(config['baseline']['stopped']) is not bool or (config['approved'] and not config['pricesConfirmed'])
            or config['services'] != ['STORY'] or type(config['operationLimit']) is not int or config['operationLimit'] != len(BOUNDS)
            or type(config['additionalLimitSubunits']) is not int or config['additionalLimitSubunits'] != LIMIT
            or type(config['port']) is not int or config['port'] != PORT or config['origin'] != ORIGIN
            or config['stageReservationBounds'] != BOUNDS or any(type(x) is not int for x in config['stageReservationBounds'])
            or config['rates'] != RATES or any(type(n) is not int for rate in config['rates'].values() for n in rate.values())
            or config['manifestSha256'] != INPUTS_SHA256 or config['artifactSha256'] != ARTIFACT_SHA256):
        raise Failure('BLUE_DOOR_SCOPE_INVALID')
    used_names = ['started.json', 'progress.json', 'closed.json', 'stop.json', 'app.jar']
    if (any((PRIVATE / name).exists() or (PRIVATE / name).is_symlink() for name in used_names)
            or any(path.name.startswith('stage-') for path in PRIVATE.iterdir())):
        raise Failure('BLUE_DOOR_SCOPE_ALREADY_STARTED_NO_RESTART')
    for field in ['java', 'jar', 'anchor', 'databaseBase', 'ledgerCheckSource']:
        p = Path(config[field])
        if not p.is_absolute() or p != Path(os.path.normpath(p)):
            raise Failure('BLUE_DOOR_PATH_INVALID')
    uuid.UUID(config['ledgerId']); uuid.UUID(config['scopeId'])
    check_artifact(config)
    check_ledger(config, BASELINE)
    return config


def stage_path(number):
    return PRIVATE / f'stage-{number}'


def revoke(number):
    directory = stage_path(number)
    if not directory.exists():
        return
    private_directory(directory)
    current = directory / 'live-session.json'; closed = directory / 'closed-session.json'
    if current.exists() or current.is_symlink():
        private_file(current)
        if closed.exists() or closed.is_symlink():
            raise Failure('BLUE_DOOR_DUPLICATE_CLOSED_GRANT')
        current.rename(closed); sync_directory(directory)


def save_progress(progress):
    write_json(PRIVATE / 'progress.json', progress)


def read_progress():
    private_directory(PRIVATE)
    p = read_json(PRIVATE / 'progress.json')
    if p['state'] not in STATES or type(p['stage']) is not int or p['stage'] not in stage_numbers():
        raise Failure('BLUE_DOOR_PROGRESS_INVALID')
    if type(p['completedStages']) is not int or not 0 <= p['completedStages'] <= p['stage']:
        raise Failure('BLUE_DOOR_PROGRESS_INVALID')
    if p['setupHash'] != config_hash() or p['baseline'] != BASELINE or p['overallCeiling'] != BASELINE['reserved'] + LIMIT:
        raise Failure('BLUE_DOOR_PROGRESS_CHANGED')
    return p


def observe(progress, current):
    start = progress['stageStart']; number = progress['stage']; cap = BOUNDS[number - 1]
    if current['stopped'] or current['reason'] != 'NONE':
        raise Failure('BLUE_DOOR_LEDGER_STOPPED')
    if current['reserved'] > progress['overallCeiling']:
        raise Failure('BLUE_DOOR_OVERALL_CAP_EXCEEDED')
    if current == start and progress['state'] == 'waiting':
        return
    delta = current['reserved'] - start['reserved']
    if (current['operations'] != start['operations'] + 1 or not 0 < delta <= cap
            or current['sequence'] not in [start['sequence'] + 1, start['sequence'] + 2]):
        raise Failure('BLUE_DOOR_UNEXPECTED_PROGRESS')
    if progress['state'] in ['in_flight', 'awaiting_review'] and current['reserved'] != progress['latest']['reserved']:
        raise Failure('BLUE_DOOR_RESERVATION_CHANGED')
    if progress['state'] == 'awaiting_review' and current != progress['latest']:
        raise Failure('BLUE_DOOR_COMPLETION_REGRESSED')
    if progress['state'] in ['in_flight', 'awaiting_review'] and current == progress['latest']:
        return
    # One-operation server ceilings already prevent another request even if polling lags.
    revoke(number)
    marker = stage_path(number) / 'attempted.json'
    if not marker.exists():
        write_json(marker, {'stage': number, 'reservationSubunits': delta}, exclusive=True)
    progress['latest'] = current
    progress['state'] = 'awaiting_review' if current['sequence'] == start['sequence'] + 2 else 'in_flight'
    save_progress(progress)


def record_review(number, decision):
    if decision not in ['pass', 'stop']:
        raise Failure('BLUE_DOOR_REVIEW_INVALID')
    if not (PRIVATE / 'progress.json').exists():
        raise Failure('BLUE_DOOR_NOT_STARTED')
    progress = read_progress()
    if progress['stage'] != number or progress['state'] != 'awaiting_review':
        raise Failure('BLUE_DOOR_REVIEW_NOT_READY')
    config = read_json(PRIVATE / 'setup.json')
    if anchor(config) != progress['latest']:
        raise Failure('BLUE_DOOR_REVIEW_ANCHOR_CHANGED')
    write_json(stage_path(number) / 'review.json', {'stage': number, 'decision': decision,
               'checkpoint': progress['latest'], 'setupHash': progress['setupHash']}, exclusive=True)


def request_stop():
    if not (PRIVATE / 'started.json').exists():
        raise Failure('BLUE_DOOR_NOT_STARTED')
    # Make a durable stop visible to the parent even if an old stage cannot be inspected.
    unsafe = False
    try:
        if not (PRIVATE / 'stop.json').exists():
            write_json(PRIVATE / 'stop.json', {'stop': True}, exclusive=True)
    except (Failure, OSError):
        unsafe = True
    # Attempt every revocation even when the parent has exited. Never signal an unverified PID.
    for number in stage_numbers():
        try:
            revoke(number)
        except (Failure, OSError):
            unsafe = True
    if unsafe:
        raise Failure('BLUE_DOOR_STOP_REVIEW_UNSAFE_METADATA')


def stage_session(config, progress):
    require_approval(config)
    now = dt.datetime.now(dt.timezone.utc)
    expiry = dt.datetime.fromisoformat(progress['expiresAt'])
    if now >= expiry:
        raise Failure('BLUE_DOOR_EXPIRED')
    start = progress['stageStart']
    remaining = progress['overallCeiling'] - start['reserved']
    limit = min(BOUNDS[progress['stage'] - 1], remaining)
    if limit <= 0:
        raise Failure('BLUE_DOOR_NO_REMAINING_CAP')
    return {'schemaVersion': 1, 'approved': True, 'sessionId': str(uuid.uuid4()),
            'issuedAt': (now - dt.timedelta(seconds=1)).isoformat(), 'expiresAt': expiry.isoformat(),
            'allowance': 'INTEGRATION', 'databaseBase': config['databaseBase'], 'anchor': config['anchor'],
            'ledgerId': config['ledgerId'], 'baselineReservedSubunits': start['reserved'],
            'sessionLimitSubunits': limit, 'baselineOperationCount': start['operations'], 'operationLimit': 1,
            'services': ['STORY'], 'pricesConfirmed': True,
            'priceReview': PRICE_REVIEW,
            'rates': config['rates']}


def stop_child(child):
    if child is not None and child.poll() is None:
        child.terminate()
        try:
            child.wait(timeout=10)
        except subprocess.TimeoutExpired:
            child.kill(); child.wait(timeout=5)


def start_child(config, number, credential, grant, log):
    require_approval(config)
    check_pinned_artifact(config)
    environment = dict(os.environ)
    environment.pop('TWISTED_DIARY_LIVE_SESSION', None)
    environment['SARVAM_API_KEY'] = credential
    command = [config['java'], '-jar', str(PRIVATE / 'app.jar'), '--spring.profiles.active=sarvam',
               '--server.address=127.0.0.1', f'--server.port={PORT}',
               '--spring.config.additional-location=' + (PRIVATE / 'operator.properties').as_uri(),
               '--live-session=' + str(grant)]
    try:
        return subprocess.Popen(command, cwd=ROOT, env=environment, stdout=log, stderr=subprocess.STDOUT)
    finally:
        environment.pop('SARVAM_API_KEY', None)


def wait_ready(child, directory):
    for _ in range(160):
        if child.poll() is not None:
            raise Failure('BLUE_DOOR_SERVER_START_FAILED')
        try:
            with urllib.request.urlopen(ORIGIN + '/api/v1/health', timeout=1) as response:
                if response.status == 200 and 'Live processing admission: LIVE_SESSION_READY' in (directory / 'app.log').read_text():
                    owner = subprocess.run(['/usr/sbin/lsof', '-nP', f'-iTCP:{PORT}', '-sTCP:LISTEN', '-t'], capture_output=True, text=True)
                    if owner.returncode or owner.stderr.strip() or set(owner.stdout.split()) != {str(child.pid)} or child.poll() is not None:
                        raise Failure('BLUE_DOOR_PORT_OWNER_MISMATCH')
                    return
        except OSError:
            pass
        time.sleep(0.1)
    raise Failure('BLUE_DOOR_SERVER_NOT_READY')


def run(config):
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        raise Failure('BLUE_DOOR_INTERACTIVE_TERMINAL_REQUIRED')
    if config['approved'] is not True or config['pricesConfirmed'] is not True:
        raise Failure('BLUE_DOOR_LIVE_APPROVAL_REQUIRED')
    if load_setup(require_approval=True) != config:
        raise Failure('BLUE_DOOR_SETUP_CHANGED')
    frozen = config_hash()
    print('Days Retold: ' + SCOPE_DESCRIPTION + '. The key stays only in launcher/child memory until exit.')
    credential = getpass.getpass('Sarvam API key (hidden): ')
    if not credential or len(credential) > 4096 or any(ord(c) <= 32 or ord(c) > 126 for c in credential):
        raise Failure('BLUE_DOOR_KEY_FORMAT_INVALID')
    try:
        if load_setup(require_approval=True) != config or config_hash() != frozen:
            raise Failure('BLUE_DOOR_SETUP_CHANGED')
        write_json(PRIVATE / 'started.json', {'setupHash': frozen, 'baseline': BASELINE}, exclusive=True)
    except BaseException:
        credential = None
        raise
    now = dt.datetime.now(dt.timezone.utc)
    progress = {'schemaVersion': 1, 'setupHash': frozen, 'baseline': dict(BASELINE),
                'overallCeiling': BASELINE['reserved'] + LIMIT, 'expiresAt': (now + dt.timedelta(hours=1)).isoformat(),
                'stage': 1, 'state': 'preparing', 'stageStart': dict(BASELINE), 'latest': dict(BASELINE), 'completedStages': 0}
    child = None
    def interrupted(_signal, _frame):
        raise KeyboardInterrupt
    previous_handler = signal.signal(signal.SIGTERM, interrupted)
    try:
        save_progress(progress)
        pin_artifact(config)
        for number in stage_numbers():
            if config_hash() != frozen or (PRIVATE / 'stop.json').exists():
                raise Failure('BLUE_DOOR_STOPPED_OR_SETUP_CHANGED')
            progress.update(stage=number, state='preparing', stageStart=dict(progress['latest']))
            save_progress(progress)
            check_ledger(config, progress['stageStart'])
            check_pinned_artifact(config)
            directory = stage_path(number); directory.mkdir(mode=0o700)
            session = stage_session(config, progress)
            grant = directory / 'live-session.json'; write_json(grant, session, exclusive=True)
            # A port race cannot replace another server; cleanup revokes this unused grant.
            free_port()
            fd = os.open(directory / 'app.log', os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, 'w') as log:
                child = start_child(config, number, credential, grant, log)
                write_json(directory / 'process.json', {'pid': child.pid}, exclusive=True)
                wait_ready(child, directory)
                progress['state'] = 'waiting'; save_progress(progress)
                print(f'Stage {number}/{len(BOUNDS)} ready: sign in at {ORIGIN}/operator. Review the fictional entry, {STYLES[number-1]} and English, then send once.')
                print('Required local review: ' + REVIEWS[number-1])
                print('After a saved result and the required local book checks, use --review-stage with --decision pass or stop in a separate terminal. No request is sent by this launcher.')
                while True:
                    if config_hash() != frozen or (PRIVATE / 'stop.json').exists():
                        raise Failure('BLUE_DOOR_STOPPED_OR_SETUP_CHANGED')
                    if dt.datetime.now(dt.timezone.utc) >= dt.datetime.fromisoformat(progress['expiresAt']):
                        raise Failure('BLUE_DOOR_EXPIRED')
                    if child.poll() is not None:
                        raise Failure('BLUE_DOOR_SERVER_EXITED')
                    if read_progress() != progress:
                        raise Failure('BLUE_DOOR_PROGRESS_CHANGED')
                    observe(progress, anchor(config))
                    review = directory / 'review.json'
                    if review.exists():
                        decision = read_json(review)
                        if (progress['state'] != 'awaiting_review' or decision['stage'] != number
                                or decision['checkpoint'] != progress['latest'] or decision['setupHash'] != frozen):
                            raise Failure('BLUE_DOOR_REVIEW_INVALID')
                        if decision['decision'] != 'pass':
                            raise Failure('BLUE_DOOR_OPERATOR_REJECTED_RESULT')
                        progress.update(state='reviewed', completedStages=number); save_progress(progress)
                        break
                    time.sleep(0.05)
                # Review confirms the browser received/saved the result; only now stop the child.
                stop_child(child); child = None
            for _ in range(100):
                try:
                    free_port(); break
                except Failure:
                    time.sleep(0.05)
            else:
                raise Failure('BLUE_DOOR_PORT_NOT_RELEASED')
        progress['state'] = 'complete'; save_progress(progress)
        print(COMPLETION_MESSAGE)
    except BaseException:
        progress['state'] = 'stopped'
        try:
            progress['latest'] = anchor(config); save_progress(progress)
        except (Failure, OSError, ValueError):
            pass
        raise
    finally:
        credential = None
        try:
            for number in stage_numbers():
                revoke(number)
        finally:
            try:
                stop_child(child)
            finally:
                try:
                    write_json(PRIVATE / 'closed.json', {'state': progress['state'], 'completedStages': progress['completedStages']}, exclusive=True)
                finally:
                    signal.signal(signal.SIGTERM, previous_handler)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--check-plan', action='store_true')
    group.add_argument('--check', action='store_true')
    group.add_argument('--status', action='store_true')
    group.add_argument('--stop', action='store_true')
    group.add_argument('--review-stage', type=int, choices=stage_numbers())
    parser.add_argument('--decision', choices=['pass', 'stop'])
    args = parser.parse_args()
    if bool(args.review_stage) != bool(args.decision):
        parser.error('--review-stage requires --decision; --decision has no other use')
    try:
        if args.check_plan:
            check_plan(); print('BLUE_DOOR_PLAN_VALID_OFFLINE_ONLY'); return
        if args.stop:
            private_directory(PRIVATE); request_stop(); print('BLUE_DOOR_STOP_REQUESTED_NO_RETRY'); return
        if args.review_stage:
            record_review(args.review_stage, args.decision); print('BLUE_DOOR_REVIEW_RECORDED'); return
        if args.status:
            private_directory(PRIVATE)
            config = read_json(PRIVATE / 'setup.json'); current = anchor(config)
            p = read_progress() if (PRIVATE / 'progress.json').exists() else {'state': 'not_started', 'completedStages': 0, 'stage': 1}
            print(json.dumps({'state': p['state'], 'stage': p['stage'], 'completedStages': p['completedStages'],
                              'currentAnchor': current, 'preparedBaselineMatches': current == BASELINE,
                              'liveApproved': config.get('approved') is True and config.get('pricesConfirmed') is True})); return
        config = load_setup(require_approval=not args.check)
        if args.check:
            print('BLUE_DOOR_CHECK_PASSED: metadata/ledger only; approval=' + str(config['approved']) + '; no key, grant, server or provider request.'); return
        run(config)
    except KeyboardInterrupt:
        print('BLUE_DOOR_STOPPED_NO_AUTOMATIC_RETRY'); raise SystemExit(130)
    except Failure as failure:
        print(str(failure), file=sys.stderr); raise SystemExit(1)
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError):
        print('BLUE_DOOR_SAFE_FAILURE: preserve metadata and budget; no automatic retry.', file=sys.stderr); raise SystemExit(1)


if __name__ == '__main__':
    main()
