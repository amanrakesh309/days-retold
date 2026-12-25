#!/usr/bin/env python3
"""Exercise the packaged application using only loopback and synthetic input."""
import argparse
import hashlib
import json
import pathlib
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', default='java')
parser.add_argument('--port', type=int, default=18087)
parser.add_argument('--report', default='docs/progress/P0/runtime-verification.json')
args = parser.parse_args()
base = f'http://127.0.0.1:{args.port}'
jar = ROOT / 'server/build/libs/twisted-diary.jar'
results = []


def request(path, method='GET', accept='application/json', data=None, extra_headers=None):
    req = urllib.request.Request(base + path, method=method, data=data,
                                 headers={'Accept': accept, 'Content-Type': 'application/json', **(extra_headers or {})})
    try:
        response = urllib.request.urlopen(req, timeout=2)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        return response.status, dict(response.headers), response.read()


def verify_profile(profile, extra=(), reject=False, dummy_key=True):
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
            assert capabilities['allowedOperations'] == (['stories'] if enabled else [])
            assert capabilities['story']['available'] is enabled
            assert capabilities['narration']['paidAvailable'] is False
            assert capabilities['narration']['directionEnabled'] is False
            assert capabilities['narration']['voices'] == []
            assert capabilities['narration']['rulesVersion'] == 1
            assert headers.get('Cache-Control') == 'no-store'
            for route in ['/', '/today', '/diary', '/book', '/sample']:
                page_status, page_headers, page = request(route, accept='text/html')
                assert page_status == 200 and b'<div id="root"' in page, route
            for route in ['/api/v1/unknown', '/api/unknown', '/not-a-ui-route', '/error', '/assets/missing.js']:
                error_status, error_headers, error_body = request(route, accept='text/html')
                assert error_status >= 400 and 'application/json' in error_headers.get('Content-Type', ''), route
                error = json.loads(error_body)
                assert set(error) == {'code', 'message', 'retryable', 'operationId'}, route
                assert b'<html' not in error_body.lower(), route
            for route in ['/api/v1/transcriptions', '/api/v1/translations', '/api/v1/narrations']:
                write_status, _, write_body = request(route, method='POST', accept='text/html', data=b'{"excerpt":"P0_SYNTHETIC_DO_NOT_LOG"}')
                assert write_status == 503 and json.loads(write_body)['code'] == 'OPERATIONS_DISABLED'
            story_headers = {'X-Expected-Mode': capabilities['mode'], 'Idempotency-Key': str(uuid.uuid4())}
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
                assert story_status == 503, (expected, story_status)
            if enabled:
                mismatch_status, _, _ = request('/api/v1/stories', method='POST', data=story_body,
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4()),
                                   'X-Expected-Mode': 'restricted'})
                assert mismatch_status == 409
                malformed_status, _, _ = request('/api/v1/stories', method='POST',
                    data=b'{"excerpt":"fictional","style":"comedy","language":"en-IN","context":null}',
                    extra_headers={**story_headers, 'Idempotency-Key': str(uuid.uuid4())})
                assert malformed_status in [400, 422]
            log.seek(0)
            log_text = log.read().decode('utf8', errors='replace')
            assert 'P0_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'P2_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'p0-dummy-not-a-real-key' not in log_text
            results.append({'case': profile or 'default', 'pass': True, 'dummyKeyPresent': dummy_key,
                            'mode': capabilities['mode'], 'knownUiRoutes': 5,
                            'safeErrorRoutes': 5, 'blockedProcessingRoutes': 3,
                            'storyRoute': 'fixture' if expected == 'mock' else 'unavailable or restricted',
                            'modeMismatchRejected': enabled, 'comedyContextRejected': enabled,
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
          'artifactSha256': hashlib.sha256(jar.read_bytes()).hexdigest(), 'transport': 'loopback only',
          'checks': results, 'paidProviderRequests': 0,
          'scope': 'P2 story dispatch only. Local startup checks use an absent loopback service. No physical-device, hosted or paid-provider verification.'}
destination = ROOT / args.report
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(output, indent=2))
