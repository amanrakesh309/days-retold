#!/usr/bin/env python3
"""Exercise the packaged application using only loopback and synthetic input."""
import argparse
import hashlib
from http.cookies import SimpleCookie
import json
import pathlib
import subprocess
import struct
import tempfile
import time
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', default='java')
parser.add_argument('--port', type=int, default=18087)
parser.add_argument('--report', default='docs/progress/P5/runtime-verification.json')
args = parser.parse_args()
base = f'http://127.0.0.1:{args.port}'
jar = ROOT / 'server/build/libs/twisted-diary.jar'
results = []
session_cookie = None


def request(path, method='GET', accept='application/json', data=None, extra_headers=None):
    global session_cookie
    req = urllib.request.Request(base + path, method=method, data=data,
                                 headers={'Accept': accept, 'Content-Type': 'application/json',
                                          **({'Cookie': session_cookie} if session_cookie else {}), **(extra_headers or {})})
    try:
        response = urllib.request.urlopen(req, timeout=2)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        for cookie_header in response.headers.get_all('Set-Cookie', []):
            cookie = SimpleCookie(cookie_header)
            if 'JSESSIONID' in cookie:
                # Carry only this synthetic loopback session. The Secure attribute is
                # checked below; this transport does not establish hosted HTTPS.
                session_cookie = 'JSESSIONID=' + cookie['JSESSIONID'].value
        return response.status, dict(response.headers), response.read()


def verify_profile(profile, extra=(), reject=False, dummy_key=True):
    global session_cookie
    session_cookie = None
    with tempfile.TemporaryFile() as log:
        # Known dummy value only. Never read provider credentials.
        key_option = ['SARVAM_API_KEY=p0-dummy-not-a-real-key'] if dummy_key else ['-u', 'SARVAM_API_KEY']
        command = ['/usr/bin/env', *key_option,
                   'TWISTEDDIARY_BULBUL_ENABLED=true', 'SARVAM_ENABLED=true',
                   args.java, '-jar', str(jar), f'--server.port={args.port}']
        if profile:
            command.append(f'--spring.profiles.active={profile}')
        if profile == 'local' and not reject:
            # Deliberately absent loopback service: never invoke a real model in startup checks.
            command.append('--twisted-diary.ollama.base-url=http://127.0.0.1:19551')
        command.extend(extra)
        process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, cwd=ROOT)
        try:
            for _ in range(160):
                if process.poll() is not None:
                    if reject and process.returncode != 0:
                        results.append({'case': profile or 'default', 'rejectedStartup': True, 'pass': True})
                        return
                    raise AssertionError(f'Unexpected startup exit: {profile!r}, {process.returncode}')
                try:
                    if request('/api/v1/health')[0] == 200:
                        break
                except (OSError, urllib.error.URLError):
                    pass
                time.sleep(0.1)
            else:
                raise AssertionError('Startup timed out')
            assert not reject, f'Unsafe configuration started: {profile!r}'
            status, headers, body = request('/api/v1/capabilities')
            capabilities = json.loads(body)
            expected = profile or 'mock'
            assert status == 200 and capabilities['schemaVersion'] == 1
            assert capabilities['serverProfile'] == expected
            assert capabilities['mode'] == ('restricted' if expected == 'sarvam' else expected)
            enabled = expected in ['mock', 'local']
            assert capabilities['allowedOperations'] == (['stories', 'transcriptions', 'translations'] if enabled else [])
            assert capabilities['story']['available'] is enabled
            assert capabilities['narration']['paidAvailable'] is False
            assert capabilities['narration']['directionEnabled'] is False
            assert capabilities['narration']['voices'] == []
            assert capabilities['narration']['cachedReplayAvailable'] is True
            assert capabilities['narration']['fixtureAvailable'] is False
            assert capabilities['narration']['provider'] == 'disabled'
            assert capabilities['narration']['rulesVersion'] == 1
            assert capabilities['access'] == {'operatorLoginAvailable': False, 'authenticated': False, 'displayName': None}
            assert isinstance(capabilities['csrfToken'], str) and capabilities['csrfToken']
            assert headers.get('Cache-Control') == 'no-store'
            cookie_header = headers.get('Set-Cookie', '').lower()
            assert 'httponly' in cookie_header and 'samesite=lax' in cookie_header
            assert ('secure' in cookie_header) is (expected == 'sarvam')
            session_headers = {'X-CSRF-TOKEN': capabilities['csrfToken']}
            for route in ['/', '/home', '/files', '/today', '/diary', '/book', '/sample', '/operator', '/settings', '/login', '/register', '/privacy', '/feedback']:
                page_status, page_headers, page = request(route, accept='text/html')
                assert page_status == 200 and b'<div id="root"' in page, route
            for route in ['/api/v1/unknown', '/api/unknown', '/not-a-ui-route', '/error', '/assets/missing.js', '/auth/unknown']:
                error_status, error_headers, error_body = request(route, accept='text/html')
                assert error_status >= 400 and 'application/json' in error_headers.get('Content-Type', ''), route
                error = json.loads(error_body)
                assert set(error) == {'code', 'message', 'retryable', 'operationId'}, route
                assert b'<html' not in error_body.lower(), route
            for route in ['/api/v1/stories', '/api/v1/transcriptions?mode=codemix', '/api/v1/translations', '/api/v1/narrations']:
                write_status, write_headers, write_body = request(route, method='POST', accept='text/html', data=b'P4_SYNTHETIC_DO_NOT_LOG',
                    extra_headers={'Content-Type': 'audio/wav' if 'transcriptions' in route else 'application/json'})
                assert write_status == 403 and 'application/json' in write_headers.get('Content-Type', '')
                assert json.loads(write_body)['code'] == 'CSRF_REQUIRED' and json.loads(write_body)['retryable'] is False
            for route in ['/session/login', '/session/logout']:
                missing_status, missing_headers, missing_body = request(route, method='POST', accept='text/html', data=b'')
                assert missing_status == 403 and 'application/json' in missing_headers.get('Content-Type', '')
                assert json.loads(missing_body)['code'] == 'CSRF_REQUIRED'
            login_status, login_headers, login_body = request('/session/login', method='POST', data=b'username=fictional-operator&password=fictional-rejected-password',
                extra_headers={**session_headers, 'Content-Type': 'application/x-www-form-urlencoded'})
            assert login_status == 401 and 'application/json' in login_headers.get('Content-Type', '')
            assert json.loads(login_body)['code'] == 'UNAUTHENTICATED'
            # No session action retries content. Refresh only session metadata.
            status, _, body = request('/api/v1/capabilities')
            assert status == 200
            capabilities = json.loads(body)
            session_headers = {'X-CSRF-TOKEN': capabilities['csrfToken']}
            write_status, _, write_body = request('/api/v1/narrations', method='POST', accept='text/html',
                data=b'{"excerpt":"P0_SYNTHETIC_DO_NOT_LOG"}', extra_headers=session_headers)
            assert write_status == (401 if expected == 'sarvam' else 503)
            assert json.loads(write_body)['code'] == ('UNAUTHENTICATED' if expected == 'sarvam' else 'OPERATIONS_DISABLED')
            story_headers = {**session_headers, 'X-Expected-Mode': capabilities['mode'], 'Idempotency-Key': str(uuid.uuid4())}
            story_body = json.dumps({'excerpt': 'P2_SYNTHETIC_DO_NOT_LOG: A fictional kite waited.',
                                     'style': 'comedy', 'language': 'en-IN'}).encode()
            story_status, story_response_headers, story_response = request(
                '/api/v1/stories', method='POST', data=story_body, extra_headers=story_headers)
            if expected == 'mock':
                story = json.loads(story_response)
                assert story_status == 200 and story['proposal'] is None
                assert story['title'] and story['scene']
                assert story_response_headers.get('X-Provider') == 'fixture'
                assert story_response_headers.get('X-Model') == 'fixture-v1'
                assert story_response_headers.get('X-Operation-Id') == story_headers['Idempotency-Key']
                assert story_response_headers.get('Cache-Control') == 'no-store'
            else:
                assert story_status == (401 if expected == 'sarvam' else 503), (expected, story_status)
            origin_status, origin_headers, origin_body = request('/api/v1/stories', method='POST', data=story_body,
                extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4()), 'Origin': 'https://fictional-untrusted.invalid'})
            assert origin_status == 403 and 'application/json' in origin_headers.get('Content-Type', '')
            assert json.loads(origin_body)['code'] == 'ORIGIN_DENIED'
            if enabled:
                mismatch_status, _, _ = request('/api/v1/stories', method='POST', data=story_body,
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4()),
                                   'X-Expected-Mode': 'restricted'})
                assert mismatch_status == 409
                malformed_status, _, _ = request('/api/v1/stories', method='POST',
                    data=b'{"excerpt":"fictional","style":"comedy","language":"en-IN","context":null}',
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4())})
                assert malformed_status in [400, 422]
                # Synthetic silent samples exercise admission only; they are never presented as narration.
                samples = bytes(320 * 2)
                wav = b'RIFF' + struct.pack('<I', 36 + len(samples)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, 16000, 32000, 2, 16) + b'data' + struct.pack('<I', len(samples)) + samples
                audio_status, audio_headers, audio_body = request('/api/v1/transcriptions?mode=codemix', method='POST', data=wav,
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4()), 'Content-Type': 'audio/wav'})
                assert audio_status == 200 and json.loads(audio_body)['transcript'] == 'Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.'
                assert audio_headers.get('X-Provider') == 'fixture' and audio_headers.get('X-Model') == 'fixture-v1'
                translated_status, translated_headers, translated_body = request('/api/v1/translations', method='POST',
                    data=json.dumps({'text': 'I did not send the proposal.', 'sourceLanguage': 'en-IN', 'targetLanguage': 'hi-IN'}).encode(),
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4())})
                assert translated_status == 200 and json.loads(translated_body)['text'] == 'मैंने प्रस्ताव नहीं भेजा।'
                assert translated_headers.get('X-Provider') == 'fixture' and translated_headers.get('X-Model') == 'fixture-v1'
            else:
                for route in ['/api/v1/transcriptions?mode=codemix', '/api/v1/translations']:
                    disabled_status, _, _ = request(route, method='POST', data=b'fictional-invalid-body', extra_headers=story_headers)
                    assert disabled_status == 401
            logout_status, logout_headers, logout_body = request('/session/logout', method='POST', data=b'', extra_headers=session_headers)
            assert logout_status == 200 and 'application/json' in logout_headers.get('Content-Type', '')
            assert json.loads(logout_body) == {'authenticated': False}
            status, _, body = request('/api/v1/capabilities')
            assert status == 200 and json.loads(body)['csrfToken']
            assert json.loads(body)['access']['authenticated'] is False
            log.seek(0)
            log_text = log.read().decode('utf8', errors='replace')
            assert 'P0_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'P2_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'p0-dummy-not-a-real-key' not in log_text
            assert 'P4_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'fictional-rejected-password' not in log_text
            results.append({'case': profile or 'default', 'pass': True, 'dummyKeyPresent': dummy_key,
                            'mode': capabilities['mode'], 'knownUiRoutes': 13,
                            'safeErrorRoutes': 6, 'blockedProcessingRoutes': 1 if enabled else 4,
                            'fixtureTranscription': enabled, 'pairedNegationTranslation': enabled,
                            'storyRoute': 'fixture' if expected == 'mock' else 'unavailable or restricted',
                            'modeMismatchRejected': enabled, 'comedyContextRejected': enabled,
                            'csrfRequiredForAllAiPosts': True, 'csrfRequiredForSessionPosts': True,
                            'forgedOriginRejected': True, 'sessionErrorsJson': True,
                            'csrfRefreshedAfterSessionActions': True,
                            'operatorLoginAvailable': False, 'sessionCookieHttpOnly': True,
                            'sessionCookieSameSite': 'Lax', 'sessionCookieSecure': expected == 'sarvam',
                            'environmentFlagsIgnored': True, 'syntheticMarkersAbsentFromLogs': True})
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=5)


for profile in [None, 'mock', 'local', 'sarvam']:
    verify_profile(profile)
verify_profile('mock', dummy_key=False)
verify_profile('local', dummy_key=False)
verify_profile('sarvam', dummy_key=False)
for profile in ['mock,local', 'mock,sarvam', 'local,sarvam', 'mock,local,sarvam', 'production']:
    verify_profile(profile, reject=True)
verify_profile('local', ['--twisted-diary.ollama.base-url=https://example.invalid'], reject=True)
output = {'artifact': 'server/build/libs/twisted-diary.jar',
          'artifactSha256': hashlib.sha256(jar.read_bytes()).hexdigest(), 'transport': 'loopback HTTP only; synthetic session cookie carried explicitly; hosted HTTPS and browser Secure-cookie behaviour untested',
          'checks': results, 'paidProviderRequests': 0,
          'scope': 'P5 packaged security/profile admission and fixture processing; browser-owned chapter behavior is verified separately. Thirteen profile/startup scenarios; local story checks use an absent loopback service. Silent WAV is admission-only. Production paid processing remains restricted despite dummy-key/environment flags. No real keys, physical device, hosted HTTPS or paid-provider verification.'}
destination = ROOT / args.report
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(output, indent=2))
