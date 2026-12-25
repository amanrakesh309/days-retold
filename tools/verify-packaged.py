#!/usr/bin/env python3
"""Exercise the built P0 JAR using only loopback and synthetic input."""
import argparse
import json
import pathlib
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', default='java')
parser.add_argument('--port', type=int, default=18087)
parser.add_argument('--report', default='docs/progress/P0/runtime-verification.json')
args = parser.parse_args()
base = f'http://127.0.0.1:{args.port}'
jar = ROOT / 'server/build/libs/twisted-diary.jar'
results = []


def request(path, method='GET', accept='application/json', data=None):
    req = urllib.request.Request(base + path, method=method, data=data,
                                 headers={'Accept': accept, 'Content-Type': 'application/json'})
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
            assert capabilities['allowedOperations'] == []
            assert capabilities['story']['available'] is False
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
            for route in ['/api/v1/stories', '/api/v1/transcriptions', '/api/v1/translations', '/api/v1/narrations']:
                write_status, _, write_body = request(route, method='POST', accept='text/html', data=b'{"excerpt":"P0_SYNTHETIC_DO_NOT_LOG"}')
                assert write_status == 503 and json.loads(write_body)['code'] == 'OPERATIONS_DISABLED'
            log.seek(0)
            log_text = log.read().decode('utf8', errors='replace')
            assert 'P0_SYNTHETIC_DO_NOT_LOG' not in log_text
            assert 'p0-dummy-not-a-real-key' not in log_text
            results.append({'case': profile or 'default', 'pass': True, 'dummyKeyPresent': dummy_key,
                            'mode': capabilities['mode'], 'knownUiRoutes': 5,
                            'safeErrorRoutes': 5, 'blockedProcessingRoutes': 4,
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
verify_profile('sarvam', dummy_key=False)
for profile in ['mock,local', 'mock,sarvam', 'local,sarvam', 'mock,local,sarvam', 'production']:
    verify_profile(profile, reject=True)
verify_profile('local', ['--twisted-diary.ollama.base-url=https://example.invalid'], reject=True)
output = {'artifact': 'server/build/libs/twisted-diary.jar', 'transport': 'loopback only',
          'checks': results, 'paidProviderRequests': 0,
          'scope': 'P0 has no paid adapters. No physical-device, hosted or live-provider verification.'}
destination = ROOT / args.report
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(output, indent=2) + '\n')
print(json.dumps(output, indent=2))
