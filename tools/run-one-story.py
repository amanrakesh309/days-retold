#!/usr/bin/env python3
"""Owner-terminal launcher for the approved single-story session. No key is persisted or printed."""
import argparse
import datetime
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

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/p7-one-story'
BASE = 'http://127.0.0.1:8087'


class SetupFailure(Exception):
    pass


def private_file(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_mode & 0o077:
        raise SetupFailure('A private setup file is missing or has unsafe permissions.')


def anchor_state(path, ledger_id):
    private_file(path)
    lines = path.read_text().splitlines()
    if len(lines) != 9 or lines[0] != 'days-retold-budget-v1' or lines[1] != ledger_id:
        raise SetupFailure('The preserved budget anchor is unavailable.')
    try:
        sequence, integration, beta, demo, operations = map(int, lines[2:7])
    except ValueError:
        raise SetupFailure('The preserved budget anchor is unavailable.') from None
    if min(sequence, integration, beta, demo, operations) < 0 or lines[7] not in ('true', 'false'):
        raise SetupFailure('The preserved budget anchor is unavailable.')
    return {'integration': integration, 'beta': beta, 'demo': demo, 'operations': operations,
            'stopped': lines[7] == 'true'}


def revoke(session, attempted):
    # Preserve the closed grant for review; changing/removing the original path revokes the application gate.
    if session.exists():
        session.replace(session.with_name('closed-session.json'))
    with attempted.open('x') as file:
        file.write('The single approved attempt has been reserved. No automatic retry or new grant.\n')


def should_close_grant(state, config):
    baseline = config.get('baselineOperationCount', 0)
    return state['stopped'] or state['operations'] != baseline or state['integration'] < config['session']['baselineReservedSubunits']


def load_setup():
    path = PRIVATE / 'setup.json'
    private_file(path)
    config = json.loads(path.read_text())
    if config['approvedCredits'] != 1 or config['services'] != ['STORY']:
        raise SetupFailure('This launcher accepts only the approved one-story, one-credit setup.')
    if (PRIVATE / 'attempted').exists():
        raise SetupFailure('The approved attempt has already been used. Review it before approving more work.')
    jar = Path(config['jar'])
    if hashlib.sha256(jar.read_bytes()).hexdigest() != config['artifactSha256']:
        raise SetupFailure('The application artifact changed. Reverify it before live work.')
    state = anchor_state(Path(config['anchor']), config['ledgerId'])
    if state['stopped'] or any(state[name] for name in ('integration', 'beta', 'demo', 'operations')):
        raise SetupFailure('This initial one-story grant requires the intact unused approved ledger.')
    # Existing-only ledger validation is a separate main: no Spring, provider client, key or HTTP.
    command = [config['java'], '-cp', config['ledgerClasspath'], config['ledgerCheckSource'],
               config['databaseBase'], config['anchor'], config['ledgerId']]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode or result.stdout.strip() != 'LEDGER_READY_ZERO_RESERVED':
        raise SetupFailure('Existing budget validation failed. Nothing will be sent.')
    return config


def write_session(config):
    now = datetime.datetime.now(datetime.UTC)
    session = dict(config['session'])
    session['issuedAt'] = (now - datetime.timedelta(seconds=1)).isoformat()
    session['expiresAt'] = (now + datetime.timedelta(hours=1)).isoformat()
    target = PRIVATE / 'live-session.json'
    target.write_text(json.dumps(session, indent=2) + '\n')
    target.chmod(0o600)
    return target


def stop_prepared_mock(config):
    query = subprocess.run(['/usr/sbin/lsof', '-nP', '-iTCP:8087', '-sTCP:LISTEN', '-t'], capture_output=True, text=True)
    pids = {int(value) for value in query.stdout.split()}
    if not pids:
        return
    if pids != {config['preparedMockPid']}:
        raise SetupFailure('Port 8087 belongs to another process. Stop the old app deliberately before continuing.')
    with urllib.request.urlopen(BASE + '/api/v1/capabilities', timeout=2) as response:
        caps = json.load(response)
    if caps['serverProfile'] != 'mock':
        raise SetupFailure('The process on port 8087 is no longer the prepared mock app.')
    os.kill(config['preparedMockPid'], signal.SIGTERM)
    for _ in range(80):
        occupied = subprocess.run(['/usr/sbin/lsof', '-nP', '-iTCP:8087', '-sTCP:LISTEN', '-t'], capture_output=True)
        if not occupied.stdout.strip():
            return
        time.sleep(0.1)
    raise SetupFailure('The old application has not stopped. No new process was started.')


def run(config, before_session=None):
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        raise SetupFailure('Run this command directly in your own interactive terminal; never pipe a key into it.')
    print(config.get('sessionDescription', 'Days Retold: one English fantasy preview; maximum 1 integration credit. Other services stay disabled.'))
    print('The key is hidden, is not saved, and is passed only to this server process.')
    credential = getpass.getpass('Sarvam API key (hidden): ')
    if not credential or len(credential) > 4096 or any(ord(c) <= 32 or ord(c) > 126 for c in credential):
        raise SetupFailure('The key must be a nonempty single ASCII value, without spaces.')
    operator = PRIVATE / 'operator.properties'
    if config.get('reuseOperatorHash', False):
        private_file(operator)
    else:
        password = getpass.getpass('Choose a separate temporary operator password (12+ characters, hidden): ')
        if len(password) < 12 or len(password) > 64 or any(ord(c) < 33 or ord(c) > 126 for c in password) or password == credential:
            raise SetupFailure('Choose a separate 12–64 character operator password without spaces.')
        encoded = subprocess.run([config['java'], '-cp', config['cryptoJar'], config['hashSource']],
                                 input=password + '\n', capture_output=True, text=True)
        del password
        if encoded.returncode or not encoded.stdout.startswith('{bcrypt}$2'):
            raise SetupFailure('The local operator password could not be prepared.')
        operator.write_text('twisted-diary.operator.username=operator\ntwisted-diary.operator.password-hash=' + encoded.stdout.strip() + '\n')
        operator.chmod(0o600)
    if before_session is not None:
        before_session()
    session = write_session(config)
    stop_prepared_mock(config)
    environment = dict(os.environ)
    environment['SARVAM_API_KEY'] = credential
    del credential
    command = [config['java'], '-jar', config['jar'], '--server.port=8087', '--spring.profiles.active=sarvam',
               '--spring.config.additional-location=' + operator.as_uri(), '--live-session=' + str(session)]
    app = None
    try:
        with (PRIVATE / 'app.log').open('w') as log:
            app = subprocess.Popen(command, cwd=ROOT, env=environment, stdout=log, stderr=subprocess.STDOUT)
            environment.pop('SARVAM_API_KEY', None)
            (PRIVATE / 'app.pid').write_text(str(app.pid) + '\n')
            ready = False
            for _ in range(160):
                if app.poll() is not None:
                    raise SetupFailure('The application stopped during startup. Inspect its private safe admission log.')
                try:
                    with urllib.request.urlopen(BASE + '/api/v1/health', timeout=1) as response:
                        ready = response.status == 200
                except OSError:
                    pass
                if ready:
                    break
                time.sleep(0.1)
            if not ready or 'Live processing admission: LIVE_SESSION_READY' not in (PRIVATE / 'app.log').read_text():
                raise SetupFailure('Live admission is unavailable. Nothing was sent; inspect the private admission code.')
            password_hint = 'your existing temporary operator password' if config.get('reuseOperatorHash', False) else 'the password you just chose'
            print('\nServer ready. In Google Chrome, open http://127.0.0.1:8087/operator and sign in as operator with ' + password_hint + '.')
            print('Use Chrome for this local HTTP check: the in-app browser did not retain the protected session cookie. Cookie security stays enabled.')
            print('Return to Codex after signing in. Keep this terminal open; Ctrl+C stops the server.')
            print(config.get('actionDescription', 'Starting/signing in sends no diary content. The reviewed Create story action sends the single request.'))
            closed = False
            while app.poll() is None:
                if not closed:
                    try:
                        state = anchor_state(Path(config['anchor']), config['ledgerId'])
                        should_close = should_close_grant(state, config)
                    except (OSError, SetupFailure):
                        should_close = True
                    if should_close:
                        revoke(session, PRIVATE / 'attempted')
                        closed = True
                        print('The first reservation has closed the live grant. The in-flight result can finish; no new call is enabled.')
                time.sleep(0.05)
    finally:
        environment.pop('SARVAM_API_KEY', None)
        if session.exists():
            session.replace(PRIVATE / 'closed-session.json')
        if app is not None and app.poll() is None:
            app.terminate()
            try:
                app.wait(timeout=10)
            except subprocess.TimeoutExpired:
                app.kill()
                app.wait()


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate private metadata/ledger only; never read a key or start Spring.')
    args = parser.parse_args()
    try:
        config = load_setup()
        if args.check:
            print('READY: pinned artifact, private setup and existing unused ledger; no key read or provider client/request.')
            return
        run(config)
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except SetupFailure as failure:
        print(str(failure), file=sys.stderr)
        sys.exit(1)
    except (OSError, KeyError, ValueError):
        # Avoid native exceptions/tracebacks, environment values, subprocess output or private metadata.
        print('Setup unavailable. Keep the key private; review the local setup or safe admission code before continuing.', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
