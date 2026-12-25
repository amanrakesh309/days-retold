#!/usr/bin/env python3
"""Observe two fictional stories from the exact installed loopback model; never retry."""
import argparse
import hashlib
import json
import pathlib
import subprocess
import tempfile
import time
import http.cookiejar
import urllib.error
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', default='java')
parser.add_argument('--port', type=int, default=18088)
args = parser.parse_args()
base = f'http://127.0.0.1:{args.port}'
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
csrf_token = None
destination = ROOT / 'docs/progress/P2/local-model-verification.json'
destination.parent.mkdir(parents=True, exist_ok=True)

with urllib.request.urlopen('http://127.0.0.1:11434/api/tags', timeout=5) as response:
    installed = json.load(response)['models']
model = next((value for value in installed if value['name'] == 'qwen3:8b'), None)
if model is None:
    raise SystemExit('The exact qwen3:8b model is not installed. No generation was attempted.')


def request(path, data=None):
    operation = str(uuid.uuid4())
    req = urllib.request.Request(base + path, data=None if data is None else json.dumps(data).encode(),
        headers={'Content-Type': 'application/json', 'X-Expected-Mode': 'local', 'Idempotency-Key': operation, **({'X-CSRF-TOKEN': csrf_token} if csrf_token else {})})
    try:
        response = opener.open(req, timeout=65)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        return response.status, dict(response.headers), json.load(response)


results = []
with tempfile.TemporaryFile() as log:
    process = subprocess.Popen(['/usr/bin/env', 'SARVAM_API_KEY=p2-dummy-not-a-real-key',
        'SARVAM_ENABLED=true', 'TWISTEDDIARY_BULBUL_ENABLED=true', args.java, '-jar',
        str(ROOT / 'server/build/libs/twisted-diary.jar'), '--spring.profiles.active=local',
        f'--server.port={args.port}'], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    try:
        for _ in range(160):
            if process.poll() is not None:
                raise AssertionError('The local application exited before readiness.')
            try:
                if request('/api/v1/health')[0] == 200:
                    break
            except OSError:
                pass
            time.sleep(0.1)
        else:
            raise AssertionError('Local application readiness timed out.')
        status, _, capabilities = request('/api/v1/capabilities')
        assert status == 200 and capabilities['mode'] == 'local'
        csrf_token = capabilities['csrfToken']
        assert capabilities['story']['model'] == 'qwen3:8b'
        cases = [
            {'excerpt': 'A fictional traveller left a paper boat beside the window.',
             'style': 'fantasy', 'language': 'en-IN',
             'context': {'setting': 'A floating city where letters travel by kite.'}},
            {'excerpt': 'A fictional traveller made tea, then forgot where the cup was.',
             'style': 'comedy', 'language': 'hi-IN'},
        ]
        for payload in cases:
            started = time.monotonic()
            status, headers, story = request('/api/v1/stories', payload)
            result = {'style': payload['style'], 'language': payload['language'], 'httpStatus': status,
                'seconds': round(time.monotonic() - started, 3), 'provider': headers.get('X-Provider'),
                'model': headers.get('X-Model'), 'applicationResponse': story,
                'pass': status == 200}
            results.append(result)
            if status != 200:
                continue
            assert headers.get('X-Provider') == 'ollama' and headers.get('X-Model') == 'qwen3:8b'
            assert 1 <= len(story['title']) <= 80 and 1 <= len(story['scene']) <= 800
            assert (story['proposal'] is None) == (payload['style'] == 'comedy')
            if payload['language'] == 'hi-IN':
                assert any('\u0900' <= character <= '\u097f' for character in story['scene'])
        log.seek(0)
        captured_log = log.read().decode('utf8', errors='replace')
        assert all(payload['excerpt'] not in captured_log for payload in cases)
        assert 'p2-dummy-not-a-real-key' not in captured_log
        output = {'transport': '127.0.0.1 only',
            'artifactSha256': hashlib.sha256((ROOT / 'server/build/libs/twisted-diary.jar').read_bytes()).hexdigest(),
            'model': model['name'], 'digest': model['digest'],
            'modelBytes': model['size'], 'fixture': False, 'paidProviderRequests': 0,
            'automaticRetries': 0, 'requests': results,
            'scope': 'Real local text generation through the packaged application. Fictional inputs only; no speech, paid API, physical-device or hosted verification.'}
        destination.write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps({'report': str(destination.relative_to(ROOT)),
                          'requests': [{key: value for key, value in result.items() if key != 'applicationResponse'} for result in results]}, indent=2))
        assert all(result['pass'] for result in results), 'A local response failed; see the sanitized phase evidence.'
    finally:
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
