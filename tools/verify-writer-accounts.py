#!/usr/bin/env python3
"""Packaged native identity persistence and cookie configuration using fictional loopback accounts."""
import argparse
import hashlib
from http.cookies import SimpleCookie
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', default='java')
parser.add_argument('--port', type=int, default=18127)
parser.add_argument('--report', default='docs/progress/Writer-Accounts/packaged-accounts.json')
args = parser.parse_args()
jar = root / 'server/build/libs/twisted-diary.jar'
base = f'http://127.0.0.1:{args.port}'
cookie = None


def request(path, fields=None, token=None):
    global cookie
    headers = {'Accept': 'application/json'}
    if cookie: headers['Cookie'] = cookie
    if token: headers['X-CSRF-TOKEN'] = token
    if fields is not None: headers['Content-Type'] = 'application/x-www-form-urlencoded'
    req = urllib.request.Request(base + path, headers=headers,
                                 data=None if fields is None else urllib.parse.urlencode(fields).encode())
    try: response = urllib.request.urlopen(req, timeout=10)
    except urllib.error.HTTPError as error: response = error
    with response:
        for value in response.headers.get_all('Set-Cookie', []):
            parsed = SimpleCookie(value)
            if 'JSESSIONID' in parsed:
                # Deliberate synthetic cookie transport over loopback, including Secure-cookie inspection.
                cookie = 'JSESSIONID=' + parsed['JSESSIONID'].value if parsed['JSESSIONID'].value else None
        return response.status, dict(response.headers), json.loads(response.read())


with tempfile.TemporaryDirectory(prefix='days-retold-fictional-writer-') as directory:
    directory = Path(directory)
    password = 'Fictional packaged account passphrase 2026!'
    username = 'writer_' + uuid.uuid4().hex[:8]
    google_secret = 'fictional-google-client-secret'
    database = directory / 'accounts/accounts'
    account_id = None
    results = []
    for configured in (False, True):
        cookie = None
        properties = directory / 'private.properties'
        properties.write_text(f'twisted-diary.accounts.database-base={database}\n' + (
            'twisted-diary.accounts.google.enabled=true\n'
            'twisted-diary.accounts.google.client-id=fictional-client\n'
            f'twisted-diary.accounts.google.client-secret={google_secret}\n'
            'twisted-diary.accounts.google.public-base-url=https://fictional.example\n' if configured else ''))
        properties.chmod(0o600)
        log_path = directory / f'server-{configured}.log'
        with log_path.open('w') as log:
            process = subprocess.Popen([args.java, '-jar', str(jar), '--spring.profiles.active=mock',
                '--server.address=127.0.0.1', f'--server.port={args.port}',
                f'--spring.config.additional-location=file:{properties}'], cwd=directory,
                env={'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'LANG': 'en_US.UTF-8', 'TMPDIR': str(directory)},
                stdout=log, stderr=subprocess.STDOUT)
            try:
                for _ in range(160):
                    if process.poll() is not None: raise RuntimeError('Fictional account server exited.')
                    try:
                        status, headers, session = request('/auth/session')
                        if status == 200: break
                    except OSError: pass
                    time.sleep(.1)
                else: raise RuntimeError('Account server startup timed out.')
                assert session['authenticated'] is False and session['googleAvailable'] is configured
                header = headers.get('Set-Cookie', '').lower()
                assert 'httponly' in header and 'samesite=lax' in header
                assert ('secure' in header) is configured
                initial_token = session['csrfToken']
                if not configured:
                    assert request('/auth/register', {'username': username, 'password': password, 'confirmation': password})[0] == 403
                    assert request('/auth/register', {'username': username, 'displayName': 'Fictional Packaged Writer',
                        'password': password, 'confirmation': password}, initial_token)[0] == 201
                else:
                    assert request('/auth/login', {'username': username.upper(), 'password': password}, initial_token)[0] == 200
                _, _, signed_in = request('/auth/session')
                assert signed_in['authenticated'] and signed_in['csrfToken'] != initial_token
                if account_id is None: account_id = signed_in['account']['id']
                assert signed_in['account']['id'] == account_id
                assert not request('/api/v1/capabilities')[2]['access']['authenticated']
                assert request('/auth/logout', {}, signed_in['csrfToken'])[0] == 200
                assert request('/auth/session')[2]['authenticated'] is False
                assert password not in json.dumps(signed_in) and google_secret not in json.dumps(signed_in)
                results.append({'pass': True, 'googleConfigured': configured, 'cookieHttpOnly': True,
                                'cookieSameSite': 'Lax', 'cookieSecure': configured,
                                'persistentIdentityRestoredAfterRestart': configured, 'operatorAccess': False})
            finally:
                if process.poll() is None:
                    process.terminate()
                    try: process.wait(timeout=10)
                    except subprocess.TimeoutExpired: process.kill(); process.wait(timeout=5)
        log_text = log_path.read_text()
        assert password not in log_text and google_secret not in log_text
    result = {'pass': True, 'cases': results, 'artifactSha256': hashlib.sha256(jar.read_bytes()).hexdigest(),
              'accountFileMode': oct(Path(str(database) + '.mv.db').stat().st_mode & 0o777),
              'scope': 'Fictional local registration, login across process restart, logout, CSRF, identity/operator separation and cookie configuration. Secure cookies carried explicitly over loopback for inspection; hosted TLS/browser transport and live Google consent are untested. No OAuth entry/callback or Sarvam request is opened.'}
    report = root / args.report; report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))
