#!/usr/bin/env python3
"""Owner-terminal launch of the fresh, bounded reader integration session. Never saves a key."""
import argparse
import datetime as dt
import getpass
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-reader-polish-live'
PLAN = ROOT / 'docs/progress/UX-C/live-test-inputs.json'
PORT = 18157
ORIGIN = f'http://127.0.0.1:{PORT}'
BASELINE = {'sequence': 22, 'reserved': 9_694_840, 'operations': 10, 'stopped': False, 'reason': 'NONE'}
LIMIT = 10_000_000
OPERATIONS = 7
ARTIFACT_SHA256 = 'e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef'
SERVICES = ['STORY', 'TRANSCRIPTION', 'TRANSLATION']
RATES = {'storyInput': {'numeratorSubunits': 20, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'storyOutput': {'numeratorSubunits': 50, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'transcription': {'numeratorSubunits': 980000, 'denominatorUnits': 60000, 'minimumSubunits': 0},
         'translation': {'numeratorSubunits': 4000000, 'denominatorUnits': 1000, 'minimumSubunits': 0}}
spec = importlib.util.spec_from_file_location('reader_live_private_helpers', Path(__file__).with_name('run-blue-door.py'))
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)


def digest(path):
    if path.is_symlink() or not path.is_file():
        raise shared.Failure('READER_LIVE_FILE_INVALID')
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_plan():
    plan = json.loads(PLAN.read_text())
    if (plan.get('fictional') is not True or plan.get('additionalIntegrationCreditCap') != 10
            or plan.get('operationLimit') != OPERATIONS or plan.get('automaticRetries') != 0
            or plan.get('narrationCalls') != 0
            or [call['service'] for call in plan['paidCalls']] != ['STORY'] * 5 + ['TRANSCRIPTION', 'TRANSLATION']):
        raise shared.Failure('READER_LIVE_PLAN_INVALID')


def load_setup():
    shared.private_directory(PRIVATE)
    for name in ['attempted', 'live-session.json', 'closed-session.json', 'operator.properties', 'app.jar', 'stop-requested']:
        if (PRIVATE / name).exists() or (PRIVATE / name).is_symlink():
            raise shared.Failure('READER_LIVE_SCOPE_USED_NO_RESTART')
    config = shared.read_json(PRIVATE / 'setup.json')
    check_plan()
    if (config.get('approved') is not True or config.get('pricesConfirmed') is not True
            or config.get('baseline') != BASELINE or config.get('additionalLimitSubunits') != LIMIT
            or type(config.get('additionalLimitSubunits')) is not int
            or config.get('operationLimit') != OPERATIONS or type(config.get('operationLimit')) is not int
            or config.get('services') != SERVICES or config.get('rates') != RATES
            or config.get('port') != PORT or config.get('origin') != ORIGIN
            or config.get('planSha256') != digest(PLAN)
            or config.get('artifactSha256') != ARTIFACT_SHA256 or digest(Path(config['jar'])) != ARTIFACT_SHA256):
        raise shared.Failure('READER_LIVE_SCOPE_INVALID')
    # These helpers only inspect the exact existing baseline; never provision, resume or refund.
    shared.PORT = PORT
    shared.check_ledger(config, BASELINE)
    return config


def close_grant():
    grant = PRIVATE / 'live-session.json'
    if grant.exists():
        shared.private_file(grant)
        if (PRIVATE / 'closed-session.json').exists():
            raise shared.Failure('READER_LIVE_CLOSED_GRANT_EXISTS')
        grant.replace(PRIVATE / 'closed-session.json')
        shared.sync_directory(PRIVATE)


def must_close(state):
    return (state['stopped'] or state['reason'] != 'NONE' or state['operations'] < BASELINE['operations']
            or state['operations'] >= BASELINE['operations'] + OPERATIONS
            or state['reserved'] < BASELINE['reserved'] or state['reserved'] > BASELINE['reserved'] + LIMIT)


def grant(config, now):
    return {'schemaVersion': 1, 'approved': True, 'sessionId': config['sessionId'],
            'issuedAt': (now - dt.timedelta(seconds=1)).isoformat(),
            'expiresAt': (now + dt.timedelta(hours=1)).isoformat(),
            'allowance': 'INTEGRATION', 'databaseBase': config['databaseBase'], 'anchor': config['anchor'],
            'ledgerId': config['ledgerId'], 'baselineReservedSubunits': BASELINE['reserved'],
            'baselineOperationCount': BASELINE['operations'], 'operationLimit': OPERATIONS,
            'sessionLimitSubunits': LIMIT, 'services': SERVICES, 'pricesConfirmed': True,
            'priceReview': 'Owner authorised bounded testing on 2026-12-27. Retain all earlier holds; maximum 10 additional integration credits. Standard account conversion previously confirmed; reserve twice public ex-GST rates. No narration or automatic retry.',
            'rates': RATES}


def read_operator_hash(config, env, credential):
    while True:
        password = getpass.getpass('Choose a separate temporary operator password (12–64 characters; spaces allowed; hidden): ')
        if (12 <= len(password) <= 64 and password.strip()
                and all(32 <= ord(c) <= 126 for c in password) and password != credential):
            break
        print('READER_LIVE_SEPARATE_PASSWORD_REQUIRED: Use 12–64 English letters, numbers, punctuation or spaces, and a password different from the API key. Enter another password, or press Ctrl+C to cancel.')
    encoded = subprocess.run([config['java'], '-cp', config['cryptoJar'], config['hashSource']],
                             input=password + '\n', capture_output=True, text=True, env=env)
    del password
    if encoded.returncode or not encoded.stdout.strip().startswith('{bcrypt}$2'):
        raise shared.Failure('READER_LIVE_OPERATOR_HASH_FAILED: Could not prepare the local password. No grant or server was created.')
    return encoded.stdout.strip()


def run(config):
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        raise shared.Failure('READER_LIVE_OWNER_TERMINAL_REQUIRED: never pipe or paste a key into chat.')
    print('Days Retold: five stories, one short transcription, one translation; at most 10 additional integration credits.')
    print('This fresh port leaves the existing apps untouched. Key entry and login do not submit content.')
    credential = getpass.getpass('Sarvam API key (hidden, never saved): ')
    if not credential or len(credential) > 4096 or any(ord(c) <= 32 or ord(c) > 126 for c in credential):
        raise shared.Failure('READER_LIVE_KEY_FORMAT_INVALID')
    env = {k: os.environ[k] for k in ['PATH', 'HOME', 'TMPDIR', 'LANG'] if k in os.environ}
    operator_hash = read_operator_hash(config, env, credential)
    # Recheck after hidden entry, before any marker, grant, process or HTTP.
    if load_setup() != config:
        raise shared.Failure('READER_LIVE_SETUP_CHANGED')
    shared.write_json(PRIVATE / 'attempted', {'scopeUsed': True, 'automaticRestart': False}, exclusive=True)
    app = None
    now = dt.datetime.now(dt.UTC)
    try:
        payload = Path(config['jar']).read_bytes()
        if hashlib.sha256(payload).hexdigest() != ARTIFACT_SHA256:
            raise shared.Failure('READER_LIVE_ARTIFACT_CHANGED')
        fd = os.open(PRIVATE / 'app.jar', os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o400)
        with os.fdopen(fd, 'wb') as output:
            output.write(payload); output.flush(); os.fsync(output.fileno())
        operator = PRIVATE / 'operator.properties'
        fd = os.open(operator, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, 'w') as output:
            output.write('twisted-diary.operator.username=operator\ntwisted-diary.operator.password-hash=' + operator_hash + '\n')
            output.flush(); os.fsync(output.fileno())
        shared.write_json(PRIVATE / 'live-session.json', grant(config, now), exclusive=True)
        env['SARVAM_API_KEY'] = credential
        del credential
        command = [config['java'], '-jar', str(PRIVATE / 'app.jar'), '--server.address=127.0.0.1',
                   f'--server.port={PORT}', '--spring.profiles.active=sarvam',
                   '--spring.config.additional-location=' + operator.as_uri(),
                   '--live-session=' + str(PRIVATE / 'live-session.json')]
        with (PRIVATE / 'app.log').open('x') as log:
            app = subprocess.Popen(command, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT)
            env.pop('SARVAM_API_KEY', None)
            shared.write_json(PRIVATE / 'app-process.json', {'pid': app.pid, 'port': PORT}, exclusive=True)
            for _ in range(160):
                if app.poll() is not None:
                    raise shared.Failure('READER_LIVE_STARTUP_FAILED')
                try:
                    with urllib.request.urlopen(ORIGIN + '/api/v1/health', timeout=1) as response:
                        if response.status == 200:
                            break
                except OSError:
                    pass
                time.sleep(.1)
            else:
                raise shared.Failure('READER_LIVE_STARTUP_TIMEOUT')
            if 'Live processing admission: LIVE_SESSION_READY' not in (PRIVATE / 'app.log').read_text():
                raise shared.Failure('READER_LIVE_ADMISSION_NOT_READY')
            print(f'\nIn Google Chrome open {ORIGIN}/operator and sign in as operator with the password you just chose.')
            print('Return to Codex after login. Keep this terminal open. Each reviewed action is explicit; no automatic retries.')
            print('Ctrl+C stops only this child server. --stop also requests shutdown. The scope cannot be reused.')
            closed = False
            while app.poll() is None:
                if (PRIVATE / 'stop-requested').exists():
                    break
                if not closed:
                    try:
                        close = must_close(shared.anchor(config)) or dt.datetime.now(dt.UTC) >= now + dt.timedelta(hours=1)
                    except (OSError, shared.Failure):
                        close = True
                    if close:
                        close_grant(); closed = True
                        print('Live grant closed. In-flight work may finish; saved reading stays available. No new paid action is admitted.')
                time.sleep(.1)
    finally:
        env.pop('SARVAM_API_KEY', None)
        try:
            close_grant()
        finally:
            if app is not None and app.poll() is None:
                app.terminate()
                try:
                    app.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    app.kill(); app.wait()


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--check', action='store_true', help='Validate an unused scope, artifact and intact retained ledger; no key or grant.')
    group.add_argument('--stop', action='store_true', help='Request that this launcher stops its own child; never kill another process.')
    args = parser.parse_args()
    try:
        if args.stop:
            shared.private_directory(PRIVATE); shared.private_file(PRIVATE / 'attempted')
            shared.write_json(PRIVATE / 'stop-requested', {'stop': True}, exclusive=True)
            print('Stop requested for this scope only. No restart or replenishment.')
            return
        config = load_setup()
        if args.check:
            print('READER_LIVE_READY: 10 additional integration credits / 7 operations; retained ledger unchanged; no key, grant, client or request.')
        else:
            run(config)
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except EOFError:
        print('\nInput closed. No automatic restart or retry; run directly in your own Terminal.', file=sys.stderr); sys.exit(1)
    except shared.Failure as failure:
        print(str(failure), file=sys.stderr); sys.exit(1)
    except (OSError, KeyError, ValueError, TypeError):
        print('READER_LIVE_SETUP_UNAVAILABLE: preserve existing files; keep the key private.', file=sys.stderr); sys.exit(1)


if __name__ == '__main__':
    main()
