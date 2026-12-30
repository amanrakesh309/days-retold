#!/usr/bin/env python3
"""One owner-approved, ledger-limited ten-day Sarvam story comparison. Default is offline preflight."""
import argparse
import datetime as dt
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import ssl
import subprocess
import time
import urllib.request
import uuid
import zipfile

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/sarvam-ten-day/private'
OUTPUT = ROOT / 'docs/progress/Sarvam-ten-day'
PLAN = OUTPUT / 'approved-plan.json'
BASE = 'https://127.0.0.1:18881'
JAVA = '/opt/homebrew/opt/openjdk@21/bin/java'
spec = importlib.util.spec_from_file_location('fictional_book_helpers', Path(__file__).with_name('evaluate-long-book.py'))
shared = importlib.util.module_from_spec(spec); spec.loader.exec_module(shared)


class Failure(RuntimeError):
    pass


def digest(path):
    if path.is_symlink() or not path.is_file():
        raise Failure('COMPARISON_FILE_INVALID')
    return hashlib.sha256(path.read_bytes()).hexdigest()


def private_file(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_mode & 0o077:
        raise Failure('COMPARISON_PRIVATE_FILE_REQUIRED')
    return path


def save(path, value, exclusive=False):
    data = json.dumps(value, ensure_ascii=False, indent=2) + '\n'
    if exclusive:
        with path.open('x') as output:
            output.write(data)
    else:
        temporary = path.with_suffix(path.suffix + '.tmp')
        temporary.write_text(data); temporary.replace(path)


def validate_plan(plan):
    continuing = plan.get('continuation') is True
    controlled = plan.get('storyComparison') is True
    continuity = plan.get('scope') == 'sarvam-continuity'
    revised = continuity and plan.get('revision') in (2, 3, 4, 5)
    if continuity and (not controlled or continuing or plan.get('continueAfterRejection') and plan.get('revision') != 5
            or plan.get('continuationInstructionsSha256') != digest(ROOT / 'server/src/main/java/com/twisteddiary/providers/sarvam/SarvamContinuation.java')
            or plan.get('contextPolicySha256') != digest(ROOT / 'web/src/domain/story/context.ts')
            or plan.get('promptSha256') != digest(ROOT / 'server/src/main/java/com/twisteddiary/providers/sarvam/SarvamPrompt.java')
            or plan.get('priorReservedSubunits') is not None and not revised):
        raise Failure('COMPARISON_CONTINUITY_SCOPE_INVALID')
    if revised:
        prior_path = OUTPUT / {2: 'attempt-one.json', 3: 'attempt-two.json', 4: 'attempt-three.json', 5: 'attempt-four.json'}[plan['revision']]
        if (plan.get('revisionBaseReportSha256', plan.get('previousReportSha256')) != digest(prior_path)
                or plan.get('priorStoryRequests') != {2: 1, 3: 2, 4: 9, 5: 15}[plan['revision']] + (plan.get('nextEntryIndex', 0) if plan.get('continueAfterRejection') else 0)
                or plan.get('taskMaximumStoryRequests') != {2: 11, 3: 12, 4: 19, 5: 25}[plan['revision']]):
            raise Failure('COMPARISON_CONTINUITY_REVISION_INVALID')
        prior = json.loads(prior_path.read_text())
        if (prior.get('storyRequests') != {2: 1, 3: 1, 4: 7, 5: 6}[plan['revision']]
                or len(prior.get('chapters', [])) != {2: 0, 3: 0, 4: 6, 5: 5}[plan['revision']] or prior.get('status') != 'blocked'):
            raise Failure('COMPARISON_CONTINUITY_REVISION_INVALID')
    if (plan.get('approved') is not True or plan.get('fictionalOnly') is not True
            or plan.get('model') != 'sarvam-105b' or plan.get('services') != ['STORY']
            or plan.get('entries') != 10 or plan.get('maximumStoryRequests') != (11 if continuing else 10)
            or plan.get('automaticRetries') != 0 or plan.get('maximumNewReservedSubunits') != (6_500_000 if continuity and plan.get('revision') == 5 else 5_000_000)
            or plan.get('maximumCompletionTokens') != 768
            or plan.get('temperature') != (0.2 if controlled else 0.45)
            or plan.get('reasoningEffort') != (None if controlled else 'low')
            or plan.get('fixtureSha256') != digest(ROOT / 'fixtures/ten-day-book.json')
            or plan.get('memoryInstructionsSha256') != digest(ROOT / 'server/src/main/java/com/twisteddiary/story/MemoryProposalInstructions.java')):
        raise Failure('COMPARISON_SCOPE_INVALID')
    if continuing and (plan.get('previousReportSha256') != digest(OUTPUT / 'attempt-one.json')
            or not 0 < plan.get('remainingSessionReservedSubunits', 0) < 5_000_000
            or plan.get('priorReservedSubunits', 0) + plan['remainingSessionReservedSubunits'] != 5_000_000):
        raise Failure('COMPARISON_CONTINUATION_INVALID')
    if (controlled and not continuity) or plan.get('priorReservedSubunits') is not None:
        prior = plan.get('priorReservedSubunits'); remaining = plan.get('remainingSessionReservedSubunits')
        ceiling = plan['maximumNewReservedSubunits']
        if type(prior) is not int or type(remaining) is not int or not 0 < prior < ceiling or prior + remaining != ceiling:
            raise Failure('COMPARISON_ORIGINAL_CEILING_MUST_BE_RETAINED')
    if plan.get('continueAfterRejection'):
        name = plan.get('previousReport', '')
        if (not re.fullmatch(r'controlled-attempt-[0-9]{2}\.json', name)
                or plan.get('previousReportSha256') != digest(OUTPUT / name)
                or type(plan.get('nextEntryIndex')) is not int or not 1 <= plan['nextEntryIndex'] < 10):
            raise Failure('COMPARISON_REJECTED_INPUT_SCOPE_INVALID')
    return plan


def evaluate(base, plan, call, progress=None, previous=None):
    validate_plan(plan)
    if base != BASE:
        raise Failure('COMPARISON_PINNED_HTTPS_ORIGIN_REQUIRED')
    after_rejection = plan.get('continueAfterRejection') is True
    if bool(plan.get('continuation') or after_rejection) != (previous is not None):
        raise Failure('COMPARISON_PREVIOUS_REPORT_REQUIRED')
    report = {'status': 'blocked', 'model': 'sarvam-105b', 'fictionalOnly': True,
              'continuityMemory': True, 'memoryAcceptance': 'simulated by evaluation harness, not writer approval',
              'storyRequests': 0, 'paidProviderRequests': 0, 'automaticRetries': 0,
              'qualityVerified': False, 'chapters': [], 'failure': None,
              'settings': {'temperature': plan['temperature'], 'reasoningEffort': plan['reasoningEffort'], 'maxCompletionTokens': 768}}
    if previous is not None and after_rejection:
        if (previous.get('model') != 'sarvam-105b' or previous.get('fictionalOnly') is not True
                or previous.get('settings') != report['settings'] or previous.get('storyRequests') != plan.get('nextEntryIndex')
                or previous.get('status') != 'blocked' or not previous.get('failure')
                or any(c['request']['excerpt'] != shared.FIXTURE['entries'][c['number']-1]['original']
                    or c['sourceDate'] != shared.FIXTURE['entries'][c['number']-1]['date'] for c in previous.get('chapters', []))):
            raise Failure('COMPARISON_PREVIOUS_REPORT_INVALID')
        report = json.loads(json.dumps(previous))
        rejected = report.setdefault('rejectedEntries', [])
        number = plan['nextEntryIndex']; row = shared.FIXTURE['entries'][number - 1]
        if not any(item['number'] == number for item in rejected):
            rejected.append({'number': number, 'sourceDate': row['date'], 'excerpt': row['original'],
                'failure': report['failure'], 'accepted': False, 'proseRetained': False})
        report.setdefault('manualContinuations', []).append({'nextEntryNumber': number + 1,
            'rejectedEntryNumber': number, 'lastAcceptedEntryNumber': report['chapters'][-1]['number'],
            'allReservationsRetained': True, 'sameTaskCeiling': True, 'taskCapSubunits': plan['maximumNewReservedSubunits'], 'retryRejectedEntry': False})
        report['failure'] = None
    elif previous is not None:
        if (not plan.get('continuation') or previous.get('model') != 'sarvam-105b'
                or previous.get('fictionalOnly') is not True or len(previous.get('chapters', [])) != 1
                or previous.get('storyRequests') != 2 or previous.get('failure') != 'Local application returned HTTP 502 (STORY_REQUIREMENT_UNMET).'
                or previous['chapters'][0]['request']['excerpt'] != shared.FIXTURE['entries'][0]['original']):
            raise Failure('COMPARISON_PREVIOUS_REPORT_INVALID')
        report = json.loads(json.dumps(previous))
        report['manualResumptions'] = [{'completedChapters': 1, 'requestsSoFar': 2,
            'priorFailure': report['failure'], 'allReservationsRetained': True, 'originalFiveCreditCeilingUnchanged': True}]
        # This specific post-provider guard proves the rejected response was dispatched.
        report['paidProviderRequests'] = report['storyRequests']; report['failure'] = None
        report['unverifiedPaidAttempts'] = 0
    try:
        caps, _ = call(base, '/api/v1/capabilities')
        if (caps.get('serverProfile') != 'sarvam' or caps.get('mode') != 'sarvam'
                or caps.get('allowedOperations') != ['stories'] or not caps.get('csrfToken')
                or caps.get('story') != {'provider': 'sarvam', 'model': 'sarvam-105b', 'available': True}):
            raise Failure('COMPARISON_STORY_ONLY_SESSION_REQUIRED')
        completed = plan['nextEntryIndex'] if after_rejection else len(report['chapters'])
        memory = report['chapters'][-1]['simulatedApprovedMemory'] if report['chapters'] else None
        report['status'] = 'running'
        for index, row in enumerate(shared.FIXTURE['entries']):
            if index < completed: continue
            if report['storyRequests'] >= plan['maximumStoryRequests']:
                raise Failure('COMPARISON_OPERATION_CAP_REACHED')
            body = {'excerpt': row['original'], 'style': 'fantasy', 'language': 'en-IN',
                    'context': shared.reviewed_context(row, memory, report['chapters'], True)}
            headers = {'X-CSRF-TOKEN': caps['csrfToken'], 'Origin': base,
                       'X-Expected-Mode': 'sarvam', 'Idempotency-Key': str(uuid.uuid4())}
            report['storyRequests'] += 1; started = time.monotonic()
            story, metadata = call(base, '/api/v1/stories', body, headers)
            if metadata.get('X-Provider') != 'sarvam' or metadata.get('X-Model') != 'sarvam-105b':
                raise Failure('COMPARISON_PROVIDER_METADATA_MISMATCH')
            report['paidProviderRequests'] += 1
            proposal = story.get('proposal')
            if not isinstance(proposal, dict) or not story.get('scene') or not proposal.get('recap', '').strip():
                raise Failure('COMPARISON_RESPONSE_UNUSABLE')
            try:
                memory = shared.simulated_approval(proposal, memory, row, True)
            except RuntimeError:
                # Fictional validated application output, retained separately; never provider JSON or logs.
                report.setdefault('unacceptedCandidates', []).append({'number': index + 1, 'sourceDate': row['date'],
                    'request': body, 'response': story, 'accepted': False, 'reason': 'COMPARISON_MEMORY_APPROVAL_FAILED'})
                raise Failure('COMPARISON_MEMORY_APPROVAL_FAILED') from None
            report['chapters'].append({'number': index + 1, 'sourceDate': row['date'],
                'requestBytes': len(json.dumps(body, ensure_ascii=False).encode()),
                'seconds': round(time.monotonic() - started, 2), 'request': body, 'response': story,
                'simulatedApprovedMemory': memory,
                'review': {key: None for key in ('faithfulness_1_to_5', 'continuity_1_to_5', 'progression_1_to_5', 'prose_1_to_5', 'notes')}})
            if progress:
                progress(report)
        report['status'] = 'awaiting-human-quality-review'
        report['allTenInputsAttempted'] = report['storyRequests'] == 10
        report['completeAcceptedBook'] = len(report['chapters']) == 10
    except RuntimeError as error:
        report['failure'] = str(error) if isinstance(error, Failure) or re.fullmatch(r'Local application returned HTTP \d{3}(?: \([A-Z_]+\)\.)?', str(error)) else 'COMPARISON_STOPPED_WITHOUT_RETRY'
        report['status'] = 'blocked'
        if any(code in report['failure'] for code in ['STORY_REQUIREMENT_UNMET','STORY_RECAP_UNCHANGED','STORY_OPENING_REPEATED','STORY_THREAD_REOPENED','STORY_THREAD_RESOLUTION_INVALID','STORY_MEMORY_UNUSABLE']) and report['paidProviderRequests'] < report['storyRequests']:
            report['paidProviderRequests'] += 1
    except Exception:
        report['failure'] = 'COMPARISON_STOPPED_WITHOUT_RETRY'; report['status'] = 'blocked'
    report['unverifiedPaidAttempts'] = report['storyRequests'] - report['paidProviderRequests']
    return report


def anchor(config):
    lines = private_file(Path(config['anchor'])).read_text().splitlines()
    if len(lines) != 9 or lines[:2] != ['days-retold-budget-v1', config['ledgerId']]:
        raise Failure('COMPARISON_ANCHOR_INVALID')
    numbers = [int(value) for value in lines[2:7]]
    if min(numbers) < 0 or lines[7] not in ('true', 'false') or lines[8] != 'NONE' or lines[7] != 'false':
        raise Failure('COMPARISON_RETAINED_LEDGER_PAUSED')
    return {'sequence': numbers[0], 'reserved': numbers[1], 'beta': numbers[2], 'demo': numbers[3], 'operations': numbers[4]}


def helper(mode, *arguments, input_text=None):
    classpath = str(PRIVATE / 'classes') + ':' + str(PRIVATE / 'lib/*')
    result = subprocess.run([JAVA, '-cp', classpath, str(ROOT / 'tools/SarvamBookPreflight.java'), mode, *map(str, arguments)],
        input=input_text, capture_output=True, text=True, env={'PATH': '/usr/bin:/bin:/opt/homebrew/bin'})
    if result.returncode:
        raise Failure('COMPARISON_OFFLINE_HELPER_FAILED')
    return result.stdout.strip()


def prepare(plan):
    validate_plan(plan)
    if PRIVATE.is_symlink() or PRIVATE.stat().st_mode & 0o077:
        raise Failure('COMPARISON_PRIVATE_DIRECTORY_REQUIRED')
    if any((PRIVATE / name).exists() for name in ['attempted.json', 'live-session.json', 'closed-session.json']):
        raise Failure('COMPARISON_SCOPE_USED_NO_RESTART')
    jar = ROOT / 'server/build/libs/twisted-diary.jar'
    if digest(jar) != plan.get('artifactSha256'):
        raise Failure('COMPARISON_ARTIFACT_CHANGED')
    copied = PRIVATE / 'app.jar'
    if not copied.exists():
        shutil.copyfile(jar, copied); copied.chmod(0o400)
        with zipfile.ZipFile(copied) as archive:
            for name in archive.namelist():
                if not name.endswith('/') and name.startswith(('BOOT-INF/classes/', 'BOOT-INF/lib/')):
                    target = PRIVATE / name.removeprefix('BOOT-INF/')
                    if '..' in Path(name).parts:
                        raise Failure('COMPARISON_ARCHIVE_INVALID')
                    target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(archive.read(name))
    if digest(copied) != plan['artifactSha256']:
        raise Failure('COMPARISON_ARTIFACT_CHANGED')
    config = json.loads(private_file(ROOT / 'runtime/journal-flow-live/setup.json').read_text())
    if config.get('pricesConfirmed') is not True or any(config['rates'][key] != plan['rates'][key] for key in plan['rates']):
        raise Failure('COMPARISON_RETAINED_PRICE_TERMS_CHANGED')
    before = anchor(config)
    session_limit = plan.get('remainingSessionReservedSubunits', plan['maximumNewReservedSubunits'])
    if plan.get('priorReservedSubunits'):
        baseline_path = ROOT / ('runtime/sarvam-continuity/private/baseline.json' if plan.get('scope') == 'sarvam-continuity' else 'runtime/sarvam-ten-day/private/baseline.json')
        original = json.loads(private_file(baseline_path).read_text())['baseline']
        if before['reserved'] - original['reserved'] != plan['priorReservedSubunits']:
            raise Failure('COMPARISON_PRIOR_RESERVATION_CHANGED')
    if before['reserved'] + session_limit > 30_000_000:
        raise Failure('COMPARISON_INTEGRATION_CAP_EXCEEDED')
    database = private_file(Path(config['databaseBase'] + '.mv.db'))
    hashes = {str(path): digest(path) for path in [database, Path(config['anchor'])]}
    disposable = PRIVATE / 'ledger-check'; disposable.mkdir(exist_ok=True)
    volume = disposable / 'volume'; independent = disposable / 'independent'
    volume.mkdir(exist_ok=True); independent.mkdir(exist_ok=True)
    db_copy = volume / 'spending.mv.db'; anchor_copy = independent / 'state'
    shutil.copyfile(database, db_copy); shutil.copyfile(config['anchor'], anchor_copy)
    db_copy.chmod(0o600); anchor_copy.chmod(0o600)
    if helper('ledger', volume / 'spending', anchor_copy, config['ledgerId'], before['reserved'], before['operations']) != 'RETAINED_LEDGER_COPY_VERIFIED':
        raise Failure('COMPARISON_LEDGER_COPY_FAILED')
    if any(digest(Path(path)) != value for path, value in hashes.items()):
        raise Failure('COMPARISON_BASELINE_CHANGED_DURING_PREFLIGHT')
    forecast = json.loads(helper('forecast', ROOT / 'fixtures/ten-day-book.json'))
    if plan.get('continuation') or plan.get('continueAfterRejection'):
        forecast['remainingRequestUpperBounds'] = forecast['perRequestUpperBounds'][1:]
        if plan.get('continueAfterRejection'):
            forecast['remainingRequestUpperBounds'] = forecast['perRequestUpperBounds'][plan['nextEntryIndex']:]
        forecast['maximumRemainingReservedSubunits'] = sum(forecast['remainingRequestUpperBounds'])
    forecast_total = forecast.get('maximumRemainingReservedSubunits', forecast['maximumReservedSubunits'])
    if forecast['requests'] != 10 or forecast['providerRequests'] != 0 or (forecast_total > session_limit and not plan.get('storyComparison')):
        raise Failure('COMPARISON_FORECAST_EXCEEDS_CAP')
    forecast['worstCaseSequenceFitsRemainingCap'] = forecast_total <= session_limit
    forecast['perRequestAdmissionStillRequired'] = True
    forecast.update({'retainedLedgerCopyVerified': True, 'originalLedgerUnchanged': True,
                     'sessionCapSubunits': session_limit, 'comparisonCapSubunits': plan['maximumNewReservedSubunits'], 'maximumStoryRequests': plan['maximumStoryRequests'],
                     'artifactSha256': plan['artifactSha256']})
    save(OUTPUT / 'preflight.json', forecast)
    save(PRIVATE / 'baseline.json', {'config': config, 'baseline': before, 'hashes': hashes})
    return config, before


def credential():
    path = private_file(ROOT / 'runtime/hosted-repair/private/sarvam.env')
    values = [line.removeprefix('export ').split('=', 1)[1].strip().strip('\"\'')
              for line in path.read_text().splitlines() if line.removeprefix('export ').startswith('SARVAM_API_KEY=')]
    if len(values) != 1 or not values[0] or not all(33 <= ord(char) <= 126 for char in values[0]):
        raise Failure('COMPARISON_PRIVATE_CREDENTIAL_UNAVAILABLE')
    return values[0]


class SecureLoopback:
    def __init__(self):
        # Trust only this isolated loopback certificate; hostname verification stays enabled.
        context = ssl.create_default_context(cafile=str(PRIVATE / 'localhost.pem'))
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), shared.NoRedirects(),
            urllib.request.HTTPSHandler(context=context),
            urllib.request.HTTPCookieProcessor(shared.http.cookiejar.CookieJar()))

    def __call__(self, origin, path, body=None, headers=None):
        if origin != BASE or not path.startswith('/') or path.startswith('//'):
            raise Failure('COMPARISON_PINNED_HTTPS_ORIGIN_REQUIRED')
        request = urllib.request.Request(BASE + path,
            data=json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
            headers={'Accept': 'application/json', 'Content-Type': 'application/json', **(headers or {})})
        try:
            with self.opener.open(request, timeout=65) as response:
                return json.load(response), response.headers
        except shared.urllib.error.HTTPError as error:
            code = None
            try:
                candidate = json.load(error).get('code')
                if isinstance(candidate, str) and re.fullmatch('[A-Z_]+', candidate): code = candidate
            except Exception:
                pass
            raise Failure(f'Local application returned HTTP {error.code}' + (f' ({code}).' if code else '.')) from None


def tls_settings():
    password = secrets.token_urlsafe(40)
    env = {'PATH': '/usr/bin:/bin:/opt/homebrew/bin', 'COMPARISON_TLS_PASSWORD': password}
    keytool = str(Path(JAVA).with_name('keytool'))
    commands = [
        ['-genkeypair', '-alias', 'loopback', '-keyalg', 'EC', '-groupname', 'secp256r1', '-validity', '1',
         '-dname', 'CN=Days Retold local comparison', '-ext', 'SAN=IP:127.0.0.1', '-storetype', 'PKCS12',
         '-keystore', str(PRIVATE / 'localhost.p12'), '-storepass:env', 'COMPARISON_TLS_PASSWORD'],
        ['-exportcert', '-rfc', '-alias', 'loopback', '-keystore', str(PRIVATE / 'localhost.p12'),
         '-storepass:env', 'COMPARISON_TLS_PASSWORD', '-file', str(PRIVATE / 'localhost.pem')]]
    for command in commands:
        result = subprocess.run([keytool, *command], env=env, capture_output=True)
        if result.returncode: raise Failure('COMPARISON_LOOPBACK_TLS_FAILED')
    return '\nserver.ssl.enabled=true\nserver.ssl.key-store=' + (PRIVATE / 'localhost.p12').as_uri() + '\nserver.ssl.key-store-password=' + password + '\n'


def stop_child(app):
    if app is not None and app.poll() is None:
        app.terminate()
        try: app.wait(timeout=10)
        except subprocess.TimeoutExpired: app.kill(); app.wait(timeout=5)


def login_child(app, password):
    client = SecureLoopback()
    for _ in range(100):
        if app.poll() is not None: raise Failure('COMPARISON_LIVE_STARTUP_FAILED')
        try:
            caps, _ = client(BASE, '/api/v1/capabilities'); break
        except Exception:
            time.sleep(.1)
    else: raise Failure('COMPARISON_STARTUP_TIMEOUT')
    try:
        authenticated = form(client, '/session/login', {'username': 'comparison_operator', 'password': password}, caps['csrfToken'])
    except shared.urllib.error.HTTPError as error:
        raise Failure(f'COMPARISON_OPERATOR_LOGIN_HTTP_{error.code}') from None
    if authenticated.get('authenticated') is not True:
        raise Failure('COMPARISON_OPERATOR_LOGIN_FAILED')
    return client


def form(client, path, fields, token):
    request = urllib.request.Request(BASE + path, data=shared.urllib.parse.urlencode(fields).encode(), headers={
        'Content-Type': 'application/x-www-form-urlencoded', 'Origin': BASE, 'X-CSRF-TOKEN': token, 'Accept': 'application/json'})
    with client.opener.open(request, timeout=10) as response:
        return json.load(response)


def run(plan, config, before, previous=None):
    port_check = subprocess.run(['/usr/sbin/lsof', '-nP', '-iTCP:18881', '-sTCP:LISTEN', '-t'], capture_output=True)
    if port_check.returncode != 1 or port_check.stdout:
        raise Failure('COMPARISON_PORT_NOT_FREE')
    if anchor(config) != before:
        raise Failure('COMPARISON_BASELINE_CHANGED')
    password = secrets.token_urlsafe(40)
    encoded = helper('hash', input_text=password + '\n')
    operator = PRIVATE / 'operator.properties'
    with operator.open('x') as output:
        output.write('twisted-diary.operator.username=comparison_operator\ntwisted-diary.operator.password-hash=' + encoded + '\n' + tls_settings())
    command = [JAVA, '-jar', str(PRIVATE / 'app.jar'), '--spring.profiles.active=sarvam',
        '--server.address=127.0.0.1', '--server.port=18881', '--spring.config.additional-location=' + operator.as_uri(),
        '--twisted-diary.accounts.database-base=' + str(PRIVATE / 'accounts/accounts')]
    # First exercise real Secure-cookie login with no live grant, key or paid client.
    with (PRIVATE / 'login-probe.log').open('x') as probe_log:
        probe = subprocess.Popen(command, env={'PATH': '/usr/bin:/bin:/opt/homebrew/bin'}, stdout=probe_log, stderr=subprocess.STDOUT)
        try:
            probe_client = login_child(probe, password)
            probe_caps, _ = probe_client(BASE, '/api/v1/capabilities')
            if probe_caps.get('allowedOperations') or not probe_caps.get('access', {}).get('authenticated'):
                raise Failure('COMPARISON_KEYLESS_PROBE_FAILED')
            save(OUTPUT / 'login-probe.json', {'verified': True, 'httpsCertificateVerified': True,
                'secureCookieOperatorLogin': True, 'liveGrant': False, 'providerKeyLoaded': False, 'paidRequests': 0})
        finally: stop_child(probe)
    now = dt.datetime.now(dt.UTC)
    grant = {'schemaVersion': 1, 'approved': True, 'sessionId': str(uuid.uuid4()),
        'issuedAt': (now - dt.timedelta(seconds=1)).isoformat(), 'expiresAt': (now + dt.timedelta(hours=1)).isoformat(),
        'allowance': 'INTEGRATION', 'databaseBase': config['databaseBase'], 'anchor': config['anchor'], 'ledgerId': config['ledgerId'],
        'baselineReservedSubunits': before['reserved'], 'baselineOperationCount': before['operations'],
        'sessionLimitSubunits': plan.get('remainingSessionReservedSubunits', plan['maximumNewReservedSubunits']),
        'operationLimit': plan['maximumStoryRequests'] - (previous['storyRequests'] if previous else 0),
        'services': ['STORY'], 'pricesConfirmed': True, 'priceReview': plan['priceReview'], 'rates': plan['rates']}
    if plan.get('storyComparison'): grant['storyComparison'] = True
    save(PRIVATE / 'attempted.json', {'scopeUsed': True, 'automaticRestart': False}, exclusive=True)
    save(PRIVATE / 'live-session.json', grant, exclusive=True)
    environment = {'PATH': '/usr/bin:/bin:/opt/homebrew/bin'}
    app = None; report = None
    try:
        environment['SARVAM_API_KEY'] = credential()
        with (PRIVATE / 'app.log').open('x') as log:
            app = subprocess.Popen(command + ['--live-session=' + str(PRIVATE / 'live-session.json')], env=environment, stdout=log, stderr=subprocess.STDOUT)
            environment.pop('SARVAM_API_KEY', None)
            client = login_child(app, password)
            if 'Live processing admission: LIVE_SESSION_READY' not in (PRIVATE / 'app.log').read_text():
                raise Failure('COMPARISON_LIVE_ADMISSION_NOT_READY')
            del password
            def progress(result):
                save(OUTPUT / 'run-one.json', result)
                row = result['chapters'][-1]
                print(json.dumps({'completedChapter': row['number'], 'seconds': row['seconds'], 'storyRequests': result['storyRequests']}), flush=True)
            report = evaluate(BASE, plan, client, progress, previous)
            save(OUTPUT / 'run-one.json', report)
    finally:
        environment.pop('SARVAM_API_KEY', None)
        active = PRIVATE / 'live-session.json'
        if active.exists():
            active.rename(PRIVATE / 'closed-session.json')
        stop_child(app)
        # A failed provider operation may deliberately pause the ledger; never resume or release it here.
        lines = private_file(Path(config['anchor'])).read_text().splitlines()
        after = {'reserved': int(lines[3]), 'operations': int(lines[6]), 'stopped': lines[7] == 'true', 'reason': lines[8]}
        delta = after['reserved'] - before['reserved']; operations = after['operations'] - before['operations']
        session_limit = plan.get('remainingSessionReservedSubunits', plan['maximumNewReservedSubunits'])
        maximum_operations = plan['maximumStoryRequests'] - (previous['storyRequests'] if previous else 0)
        save(OUTPUT / 'spending-result.json', {'newReservedSubunits': delta, 'newOperations': operations,
            'comparisonTotalReservedSubunits': delta + plan.get('priorReservedSubunits', 0),
            'comparisonTotalOperations': operations + plan.get('priorStoryRequests', previous['storyRequests'] if previous else 0),
            'capSubunits': plan['maximumNewReservedSubunits'], 'sessionCapSubunits': session_limit, 'maximumOperations': maximum_operations,
            'withinCap': 0 <= delta <= session_limit and 0 <= operations <= maximum_operations,
            'ledgerStopped': after['stopped'], 'stopReason': after['reason'], 'allEarlierReservationsRetained': delta >= 0,
            'grantClosed': not active.exists(), 'childServerStopped': app is None or app.poll() is not None,
            'invoiceDebitVerified': False, 'automaticRetries': 0})
    return report


def main():
    global PRIVATE, OUTPUT, PLAN
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run', action='store_true', help='Use the approved one-use STORY-only grant under its explicit request and reservation caps.')
    parser.add_argument('--resume', action='store_true', help='Explicitly continue the reviewed failed sequence under its retained original ceiling.')
    parser.add_argument('--controlled', action='store_true', help='Fresh comparison book with explicitly approved Muse-matched sampling; retains prior holds.')
    parser.add_argument('--after-rejection', action='store_true', help='Explicitly test remaining dates using the last accepted memory; no retry of the rejected date.')
    parser.add_argument('--continuity', action='store_true', help='Owner-authorised ten-entry continuity evaluation, pinned to its explicit task ceiling with no automatic retries.')
    parser.add_argument('--revision-two', action='store_true', help='Explicit fresh ten-entry book after the retained first length failure; same total five-credit ceiling.')
    parser.add_argument('--revision-three', action='store_true', help='Explicit fresh book after tightening first-chapter identity, retaining both failed starts and the same ceiling.')
    parser.add_argument('--revision-four', action='store_true', help='Explicit final fresh book after reviewing six clipped scenes; retain all prior attempts under the same five-credit ceiling.')
    parser.add_argument('--revision-five', action='store_true', help='Explicit final fresh ten-entry run using the stable shared prompt, under the owner-authorised retained integration allowance and a 6.5-credit task cap.')
    args = parser.parse_args()
    try:
        if args.continuity:
            PRIVATE = ROOT / ('runtime/sarvam-continuity/revision-five' if args.revision_five else 'runtime/sarvam-continuity/revision-four' if args.revision_four else 'runtime/sarvam-continuity/revision-three' if args.revision_three else 'runtime/sarvam-continuity/revision-two' if args.revision_two else 'runtime/sarvam-continuity/private')
            OUTPUT = ROOT / 'docs/progress/Sarvam-continuity'
            PLAN = OUTPUT / 'approved-plan.json'
            PRIVATE.mkdir(mode=0o700, parents=True, exist_ok=True)
        plan = validate_plan(json.loads(PLAN.read_text()))
        if args.continuity != (plan.get('scope') == 'sarvam-continuity'):
            raise Failure('COMPARISON_EXPLICIT_CONTINUITY_REQUIRED')
        if args.revision_two != (plan.get('scope') == 'sarvam-continuity' and plan.get('revision') == 2):
            raise Failure('COMPARISON_EXPLICIT_REVISION_REQUIRED')
        if args.revision_three != (plan.get('scope') == 'sarvam-continuity' and plan.get('revision') == 3):
            raise Failure('COMPARISON_EXPLICIT_REVISION_REQUIRED')
        if args.revision_four != (plan.get('scope') == 'sarvam-continuity' and plan.get('revision') == 4):
            raise Failure('COMPARISON_EXPLICIT_REVISION_REQUIRED')
        if args.revision_five != (plan.get('scope') == 'sarvam-continuity' and plan.get('revision') == 5):
            raise Failure('COMPARISON_EXPLICIT_REVISION_REQUIRED')
        if args.continuity and args.after_rejection:
            PRIVATE = ROOT / ('runtime/sarvam-continuity/revision-five-rest-' + str(plan['nextEntryIndex'] + 1))
            PRIVATE.mkdir(mode=0o700, parents=True, exist_ok=True)
        if args.resume != bool(plan.get('continuation')):
            raise Failure('COMPARISON_EXPLICIT_CONTINUATION_REQUIRED')
        if args.controlled != bool(plan.get('storyComparison')) or args.controlled and args.resume:
            raise Failure('COMPARISON_EXPLICIT_CONTROLLED_SCOPE_REQUIRED')
        if args.after_rejection != bool(plan.get('continueAfterRejection')):
            raise Failure('COMPARISON_EXPLICIT_REJECTION_REVIEW_REQUIRED')
        if args.resume:
            PRIVATE = ROOT / 'runtime/sarvam-ten-day/continuation-1'
            PRIVATE.mkdir(mode=0o700, parents=True, exist_ok=True)
        if args.controlled and not args.continuity:
            PRIVATE = ROOT / ('runtime/sarvam-ten-day/controlled-rest-' + str(plan['nextEntryIndex'] + 1) if args.after_rejection else 'runtime/sarvam-ten-day/controlled')
            PRIVATE.mkdir(mode=0o700, parents=True, exist_ok=True)
        config, before = prepare(plan)
        if not args.run:
            print('COMPARISON_PREFLIGHT_PASSED: retained ledger unchanged; no credential loaded, client created or provider request.'); return 0
        previous = json.loads((OUTPUT / plan['previousReport']).read_text()) if args.after_rejection else json.loads((OUTPUT / 'attempt-one.json').read_text()) if args.resume else None
        result = run(plan, config, before, previous)
        print(json.dumps({key: result[key] for key in ['status', 'storyRequests', 'paidProviderRequests', 'failure', 'automaticRetries']}))
        return 0 if result['status'] == 'awaiting-human-quality-review' else 1
    except Exception as error:
        print(str(error) if isinstance(error, Failure) else 'COMPARISON_STOPPED: private details withheld; no automatic retry.')
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
