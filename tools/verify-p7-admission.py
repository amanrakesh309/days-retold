#!/usr/bin/env python3
"""Packaged P7 admission using fictional files and credentials; never creates an authorised paid client."""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.request
import uuid

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java', required=True)
parser.add_argument('--port', type=int, default=18090)
parser.add_argument('--report', default='docs/progress/P7/admission-verification.json')
args = parser.parse_args()
base = f'http://127.0.0.1:{args.port}'
jar = root / 'server/build/libs/twisted-diary.jar'
results = []
with tempfile.TemporaryDirectory(prefix='days-retold-p7-admission-') as directory:
    directory = Path(directory)
    now = datetime.datetime.now(datetime.UTC)
    rate = {'numeratorSubunits': 1, 'denominatorUnits': 1, 'minimumSubunits': 0}
    fields = {'schemaVersion': 1, 'approved': False, 'sessionId': str(uuid.uuid4()),
              'issuedAt': (now - datetime.timedelta(seconds=1)).isoformat(),
              'expiresAt': (now + datetime.timedelta(minutes=20)).isoformat(), 'allowance': 'INTEGRATION',
              'databaseBase': str(directory / 'absent-volume' / 'spending'), 'anchor': str(directory / 'absent-anchor' / 'state'),
              'ledgerId': str(uuid.uuid4()), 'baselineReservedSubunits': 0, 'sessionLimitSubunits': 1000,
              'services': ['TRANSLATION'], 'pricesConfirmed': False, 'priceReview': 'Fictional admission fixture only.',
              'rates': {'translation': rate}}
    private = directory / 'private.json'
    public = directory / 'public.json'
    private.write_text(json.dumps(fields)); private.chmod(0o600)
    public.write_text(json.dumps(fields)); public.chmod(0o644)
    # Syntactic fictional operator hash activates admission validation; this is not a login test.
    operator = ['--twisted-diary.operator.username=fictional-admission',
                '--twisted-diary.operator.password-hash={bcrypt}$2b$10$' + 'A' * 53]
    cases = [
        ('mock ignores CLI session', 'mock', [f'--live-session={private}'], False, 'OFFLINE_PROFILE'),
        ('local ignores CLI session', 'local', [f'--live-session={private}', '--twisted-diary.ollama.base-url=http://127.0.0.1:19551'], False, 'OFFLINE_PROFILE'),
        ('environment session is not CLI approval', 'sarvam', [], True, 'LIVE_SESSION_REQUIRED'),
        ('unapproved private session', 'sarvam', [f'--live-session={private}'], True, 'LIVE_APPROVAL_REQUIRED'),
        ('public session permissions rejected', 'sarvam', [f'--live-session={public}'], True, 'LIVE_SESSION_NOT_PRIVATE'),
        ('operator missing before key access', 'sarvam', [f'--live-session={private}'], False, 'LIVE_OPERATOR_REQUIRED'),
    ]
    for name, profile, options, configured_operator, expected in cases:
        with tempfile.TemporaryFile() as log:
            # Replace any inherited provider value with an explicitly fictional fixture before starting Java.
            command = ['/usr/bin/env', 'SARVAM_API_KEY=fictional-p7-packaged-key', 'SARVAM_ENABLED=true',
                       'TWISTEDDIARY_BULBUL_ENABLED=true', f'TWISTED_DIARY_LIVE_SESSION={private}',
                       args.java, '-jar', str(jar), f'--server.port={args.port}', f'--spring.profiles.active={profile}',
                       *options, *(operator if configured_operator else [])]
            process = subprocess.Popen(command, cwd=root, stdout=log, stderr=subprocess.STDOUT)
            try:
                for _ in range(160):
                    if process.poll() is not None:
                        raise AssertionError(f'Admission app exited for {name}')
                    try:
                        with urllib.request.urlopen(base + '/api/v1/health', timeout=1) as response:
                            if response.status == 200:
                                break
                    except OSError:
                        pass
                    time.sleep(0.1)
                else:
                    raise AssertionError('Admission app startup timed out')
                with urllib.request.urlopen(base + '/api/v1/capabilities', timeout=2) as response:
                    caps = json.load(response)
                assert caps['serverProfile'] == profile
                assert caps['mode'] == ('restricted' if profile == 'sarvam' else profile)
                assert caps['narration']['paidAvailable'] is False and caps['narration']['voices'] == []
                if profile == 'sarvam':
                    assert caps['allowedOperations'] == []
                log.seek(0); output = log.read().decode()
                if profile == 'sarvam':
                    assert f'Live processing admission: {expected}' in output
                assert 'fictional-p7-packaged-key' not in output
                assert not (directory / 'absent-volume').exists() and not (directory / 'absent-anchor').exists()
                results.append({'case': name, 'profile': profile, 'expectedAdmission': expected, 'pass': True,
                                'paidOperationsAvailable': False, 'providerPosts': 0, 'ledgerProvisioned': False})
            finally:
                process.terminate()
                try:
                    process.wait(timeout=8)
                except subprocess.TimeoutExpired:
                    process.kill(); process.wait()
result = {'artifactSha256': hashlib.sha256(jar.read_bytes()).hexdigest(), 'checks': results,
          'scope': 'Packaged startup admission only; no processing POSTs, real keys or paid clients. Profile and key-read/factory counters are also verified by JUnit with injected loopback factories.',
          'paidProviderRequests': 0, 'sarvamCredits': 0}
report = root / args.report
report.parent.mkdir(parents=True, exist_ok=True)
report.write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({'checks': len(results), 'pass': True, 'paidProviderRequests': 0}))
