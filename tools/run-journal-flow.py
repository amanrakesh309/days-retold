#!/usr/bin/env python3
"""Start the updated local app within the remaining approved credit cap from the owner's Terminal. Never saves an API key."""
import argparse
import datetime as dt
import getpass
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'runtime/journal-flow-live'
PARENT = ROOT / 'runtime/days-retold-live'
PARENT_GRANT_SHA256 = '7694cec2c13739a8bd4001929be073d6f399e23e099e5960f8c87db9265c5f0e'
PORT = 18657
ORIGIN = f'http://days-retold-01a2b834.localhost:{PORT}'
BASELINE = {'sequence': 63, 'reserved': 18_736_661, 'operations': 29, 'stopped': False, 'reason': 'NONE'}
LIMIT = 947_086
OPERATIONS = 25
ARTIFACT_SHA256 = '6228656092ef64b2f045a967850112156aef6fa5274e1a3a792a2538768369e8'
PINSET_SHA256 = 'c19ec696dd144e134be2f48ddb6fcc8b0e614add4f238c1de8e66e3d2396bed7'
LEDGER_ID = '137f27e7-a4c1-492e-8c2c-4f69740359d4'
SERVICES = ['STORY', 'TRANSCRIPTION', 'TRANSLATION', 'NARRATION']
RATES = {'storyInput': {'numeratorSubunits': 20, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'storyOutput': {'numeratorSubunits': 50, 'denominatorUnits': 1, 'minimumSubunits': 0},
         'transcription': {'numeratorSubunits': 980000, 'denominatorUnits': 60000, 'minimumSubunits': 0},
         'translation': {'numeratorSubunits': 4000000, 'denominatorUnits': 1000, 'minimumSubunits': 0},
         'narrationFlash': {'numeratorSubunits': 4000000, 'denominatorUnits': 1000, 'minimumSubunits': 0}}
NARRATION = {'model': 'bulbul:v4-flash',
 'catalogueRevision': 'sarvam-catalogue-2026-12-28',
 'voices': [{'speaker': 'sanchita_en_companion', 'language': 'en-IN'},
            {'speaker': 'aparna_en_edtech', 'language': 'en-IN'},
            {'speaker': 'anand_hi_documentary', 'language': 'hi-IN'},
            {'speaker': 'roopa_hi_companion', 'language': 'hi-IN'},
            {'speaker': 'arnab_bn_conversation', 'language': 'bn-IN'},
            {'speaker': 'roopa_bn_conversational', 'language': 'bn-IN'},
            {'speaker': 'bhavik_gu_conversation', 'language': 'gu-IN'},
            {'speaker': 'pooja_gu_conversational', 'language': 'gu-IN'},
            {'speaker': 'chaitra_kn_narration', 'language': 'kn-IN'},
            {'speaker': 'prajwal_kn_narration', 'language': 'kn-IN'},
            {'speaker': 'anagha_ml_companion', 'language': 'ml-IN'},
            {'speaker': 'midhun_ml_companion', 'language': 'ml-IN'},
            {'speaker': 'mrunal_mr_narration', 'language': 'mr-IN'},
            {'speaker': 'mukul_mr_stories', 'language': 'mr-IN'},
            {'speaker': 'debasish_or_narration', 'language': 'od-IN'},
            {'speaker': 'barsha_or_stories', 'language': 'od-IN'},
            {'speaker': 'harpreet_pa_narration', 'language': 'pa-IN'},
            {'speaker': 'anand_pa_conversation', 'language': 'pa-IN'},
            {'speaker': 'gokul_ta_narration', 'language': 'ta-IN'},
            {'speaker': 'meenakshi_ta_narration', 'language': 'ta-IN'},
            {'speaker': 'kavitha_te_narration', 'language': 'te-IN'},
            {'speaker': 'tarun_te_narration', 'language': 'te-IN'}]}
HELPER_SHA256 = 'cbae745b40b8c892a1b65bc94084720b2d4d974f80c5046dd0949cf91098048f'
helper = Path(__file__).with_name('run-blue-door.py')
if helper.is_symlink() or hashlib.sha256(helper.read_bytes()).hexdigest() != HELPER_SHA256:
    raise SystemExit('DAYS_RETOLD_HELPER_CHANGED: existing helper was left untouched; no key was read.')
spec = importlib.util.spec_from_file_location('days_retold_private_helpers', helper)
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)


def digest(path):
    if path.is_symlink() or not path.is_file():
        raise shared.Failure('DAYS_RETOLD_FILE_INVALID')
    return hashlib.sha256(path.read_bytes()).hexdigest()


def child_environment():
    # Do not inherit Spring overrides, proxy settings, Java agents or provider credentials.
    return {'PATH': '/opt/homebrew/bin:/usr/bin:/bin', 'HOME': str(PRIVATE / 'home'),
            'TMPDIR': str(PRIVATE / 'tmp'), 'LANG': 'en_US.UTF-8'}


def check_pins(config):
    pins = config.get('filePins')
    if not isinstance(pins, dict) or hashlib.sha256(json.dumps(pins, sort_keys=True).encode()).hexdigest() != PINSET_SHA256:
        raise shared.Failure('DAYS_RETOLD_PINS_CHANGED')
    for name, expected in pins.items():
        path = Path(name)
        if not path.is_absolute() or path != Path(os.path.normpath(path)) or digest(path) != expected:
            raise shared.Failure('DAYS_RETOLD_RETAINED_FILE_CHANGED')


def check_ledger_copy(config):
    """Open only a disposable copy: H2 open/recovery can itself write to a ledger."""
    if shared.anchor(config) != BASELINE:
        raise shared.Failure('DAYS_RETOLD_BASELINE_CHANGED')
    database = Path(config['databaseBase'] + '.mv.db')
    anchor = Path(config['anchor'])
    before = [digest(database), digest(anchor)]
    with tempfile.TemporaryDirectory(prefix='days-retold-ledger-check-') as name:
        directory = Path(name)
        volume = directory / 'volume'; volume.mkdir(mode=0o700)
        independent = directory / 'independent'; independent.mkdir(mode=0o700)
        copied_db = volume / 'spending'; copied_anchor = independent / 'state'
        shutil.copyfile(database, Path(str(copied_db) + '.mv.db'))
        shutil.copyfile(anchor, copied_anchor)
        Path(str(copied_db) + '.mv.db').chmod(0o600); copied_anchor.chmod(0o600)
        if before != [digest(database), digest(anchor)]:
            raise shared.Failure('DAYS_RETOLD_BASELINE_CHANGED')
        result = subprocess.run([config['java'], '-cp', config['ledgerClasspath'], config['ledgerCheckSource'],
                                 str(copied_db), str(copied_anchor), config['ledgerId'],
                                 str(BASELINE['reserved']), str(BASELINE['operations'])],
                                capture_output=True, text=True, env=child_environment(), timeout=30)
        if result.returncode or result.stdout.strip() != 'LEDGER_READY_EXPECTED_BASELINE':
            try:
                shared.free_port()
            except shared.Failure:
                raise shared.Failure('JOURNAL_UPDATE_LEDGER_WAITING_FOR_STOP: stop the current Days Retold live Terminal with Ctrl+C so it can finish closing its ledger, then run this command again. The disposable copy was not ready; no original file, reservation, key or grant was changed.')
            raise shared.Failure('DAYS_RETOLD_LEDGER_NOT_READY')
    if before != [digest(database), digest(anchor)] or shared.anchor(config) != BASELINE:
        raise shared.Failure('DAYS_RETOLD_BASELINE_CHANGED')


def parent_ready():
    shared.private_directory(PARENT)
    if (PARENT / 'live-session.json').exists() or (PARENT / 'live-session.json').is_symlink():
        raise shared.Failure('JOURNAL_UPDATE_PARENT_ACTIVE: stop the current Days Retold live Terminal with Ctrl+C first. Every reservation stays retained.')
    shared.private_file(PARENT / 'closed-session.json')
    if digest(PARENT / 'closed-session.json') != PARENT_GRANT_SHA256:
        raise shared.Failure('JOURNAL_UPDATE_PARENT_CHANGED: preserve the earlier scope; no key or new grant was created.')


def load_setup(allow_running_parent=False):
    shared.private_directory(PRIVATE)
    for name in ['attempted', 'live-session.json', 'closed-session.json', 'stop-requested', 'app-process.json', 'app.log']:
        path = PRIVATE / name
        if path.exists() or path.is_symlink():
            raise shared.Failure('DAYS_RETOLD_SCOPE_USED_NO_RESTART')
    config = shared.read_json(PRIVATE / 'setup.json')
    expected = {'approved': True, 'pricesConfirmed': True, 'baseline': BASELINE, 'additionalLimitSubunits': LIMIT,
                'operationLimit': OPERATIONS, 'services': SERVICES, 'rates': RATES, 'narration': NARRATION,
                'port': PORT, 'origin': ORIGIN, 'ledgerId': LEDGER_ID, 'artifactSha256': ARTIFACT_SHA256,
                'databaseBase': str(ROOT / 'runtime/p7-spending/spending'), 'anchor': str(ROOT / 'runtime/p7-anchor/state'),
                'jar': str(PRIVATE / 'app.jar'), 'operatorProperties': str(PRIVATE / 'operator.properties'),
                'ledgerCheckSource': str(PRIVATE / 'ledger/CheckRetainedBudget.java'),
                'ledgerClasspath': str(PRIVATE / 'ledger/classes') + ':' + str(PRIVATE / 'ledger/h2.jar')}
    # JSON boolean/number equality must not admit True as an integer or a larger cap.
    if (set(config) != set(expected) | {'java', 'sessionId', 'filePins'}
            or any(json.dumps(config.get(key), sort_keys=True) != json.dumps(value, sort_keys=True) for key, value in expected.items())):
        raise shared.Failure('DAYS_RETOLD_SCOPE_INVALID')
    if str(uuid.UUID(config['sessionId'])) != config['sessionId'] or config['sessionId'] == LEDGER_ID:
        raise shared.Failure('DAYS_RETOLD_SCOPE_INVALID')
    for key in ['java', 'jar', 'operatorProperties', 'ledgerCheckSource', 'databaseBase', 'anchor']:
        path = Path(config[key])
        if not path.is_absolute() or path != Path(os.path.normpath(path)):
            raise shared.Failure('DAYS_RETOLD_PATH_INVALID')
    for name in ['home', 'tmp', 'ledger']:
        shared.private_directory(PRIVATE / name)
    for name in ['setup.json', 'app.jar', 'operator.properties']:
        shared.private_file(PRIVATE / name)
    if digest(PRIVATE / 'app.jar') != ARTIFACT_SHA256:
        raise shared.Failure('DAYS_RETOLD_ARTIFACT_CHANGED')
    check_pins(config)
    if shared.anchor(config) != BASELINE:
        raise shared.Failure('DAYS_RETOLD_BASELINE_CHANGED')
    shared.PORT = PORT
    if not allow_running_parent:
        parent_ready()
        try:
            shared.free_port()  # Observe occupancy only; never replace its process.
        except shared.Failure as error:
            raise shared.Failure('JOURNAL_UPDATE_PORT_BUSY: stop the current Days Retold live Terminal with Ctrl+C, then run this command again. No process was replaced and no key was read.') from error
    check_ledger_copy(config)
    check_pins(config)
    return config


def grant(config, now):
    return {'schemaVersion': 2, 'approved': True, 'sessionId': config['sessionId'],
            'issuedAt': (now - dt.timedelta(seconds=1)).isoformat(),
            'expiresAt': (now + dt.timedelta(hours=1)).isoformat(),
            'allowance': 'INTEGRATION', 'databaseBase': config['databaseBase'], 'anchor': config['anchor'],
            'ledgerId': config['ledgerId'], 'baselineReservedSubunits': BASELINE['reserved'],
            'baselineOperationCount': BASELINE['operations'], 'operationLimit': OPERATIONS,
            'sessionLimitSubunits': LIMIT, 'services': SERVICES, 'pricesConfirmed': True,
            'priceReview': 'Owner approved multilingual updates and explicit Flash within the original 5-credit cap. Retain all holds; absolute ceiling 19.683747. Public PAYG reviewed 2026-12-28; twice ex-GST rates. No Pro, automatic retry or fallback.',
            'rates': RATES, 'narration': NARRATION}


def close_grant():
    path = PRIVATE / 'live-session.json'
    if path.exists() or path.is_symlink():
        shared.private_file(path)
        if (PRIVATE / 'closed-session.json').exists() or (PRIVATE / 'closed-session.json').is_symlink():
            raise shared.Failure('DAYS_RETOLD_CLOSED_GRANT_EXISTS')
        path.replace(PRIVATE / 'closed-session.json'); shared.sync_directory(PRIVATE)


def must_close(state):
    return (state['stopped'] or state['reason'] != 'NONE' or state['sequence'] < BASELINE['sequence']
            or state['operations'] < BASELINE['operations'] or state['operations'] >= BASELINE['operations'] + OPERATIONS
            or state['reserved'] < BASELINE['reserved'] or state['reserved'] >= BASELINE['reserved'] + LIMIT)


def stop_child(app):
    if app is not None and app.poll() is None:
        app.terminate()
        try:
            app.wait(timeout=10)
        except subprocess.TimeoutExpired:
            app.kill(); app.wait(timeout=10)


def run(config):
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        raise shared.Failure('DAYS_RETOLD_OWNER_TERMINAL_REQUIRED: enter the key privately in your Terminal, never in chat.')
    parent_ready()
    print('Days Retold: live transcription, retellings, translation and Bulbul v4 Flash Listen.')
    print(f'At most {LIMIT / 1_000_000:.6f} remaining credits from the original shared 5-credit cap. Every earlier reservation stays retained.')
    print('Recording supports up to 2 minutes. Each request must fit the remaining cap; short test clips leave room for stories and Listen.')
    credential = getpass.getpass('Sarvam API key (hidden, never saved): ')
    if not credential or len(credential) > 4096 or any(ord(c) <= 32 or ord(c) > 126 for c in credential):
        raise shared.Failure('DAYS_RETOLD_KEY_FORMAT_INVALID')
    # Recheck every pinned artifact, prior closed scope and exact baseline after private entry.
    if load_setup() != config:
        raise shared.Failure('DAYS_RETOLD_SETUP_CHANGED')
    shared.write_json(PRIVATE / 'attempted', {'scopeUsed': True, 'automaticRestart': False}, exclusive=True)
    now = dt.datetime.now(dt.UTC); app = None; env = child_environment()
    try:
        shared.write_json(PRIVATE / 'live-session.json', grant(config, now), exclusive=True)
        env['SARVAM_API_KEY'] = credential
        del credential
        command = [config['java'], '-jar', config['jar'], '--server.address=127.0.0.1', f'--server.port={PORT}',
                   '--spring.profiles.active=sarvam', '--spring.config.additional-location=' + Path(config['operatorProperties']).as_uri(),
                   '--live-session=' + str(PRIVATE / 'live-session.json')]
        with (PRIVATE / 'app.log').open('x') as log:
            app = subprocess.Popen(command, cwd=PRIVATE, env=env, stdout=log, stderr=subprocess.STDOUT)
            env.pop('SARVAM_API_KEY', None)
            shared.write_json(PRIVATE / 'app-process.json', {'pid': app.pid, 'port': PORT}, exclusive=True)
            health = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            for _ in range(160):
                if app.poll() is not None:
                    raise shared.Failure('DAYS_RETOLD_STARTUP_FAILED: grant closed; reservations retained.')
                try:
                    with health.open(f'http://127.0.0.1:{PORT}/api/v1/health', timeout=1) as response:
                        if response.status == 200:
                            break
                except OSError:
                    pass
                time.sleep(.1)
            else:
                raise shared.Failure('DAYS_RETOLD_STARTUP_TIMEOUT: grant closed; reservations retained.')
            if 'Live processing admission: LIVE_SESSION_READY' not in (PRIVATE / 'app.log').read_text():
                raise shared.Failure('DAYS_RETOLD_ADMISSION_NOT_READY: grant closed; reservations retained.')
            print(f'\nServer is ready. Open {ORIGIN}/operator and sign in as operator with your existing temporary password.')
            print('Keep this Terminal open. Each processing action uses the shared cap. Key entry and login submit no content.')
            print('This is the same live host and browser storage. Existing diary entries and chapters stay here. Other app servers are untouched.')
            print('Ctrl+C stops this child only; --stop requests the same. This session cannot restart or replenish itself.')
            closed = False
            while app.poll() is None:
                if (PRIVATE / 'stop-requested').exists():
                    break
                if not closed:
                    try:
                        close = must_close(shared.anchor(config)) or dt.datetime.now(dt.UTC) >= now + dt.timedelta(hours=1)
                    except (OSError, ValueError, shared.Failure):
                        close = True
                    if close:
                        close_grant(); closed = True
                        print('Live session closed. Saved reading remains available. Every reservation stays retained.')
                time.sleep(.1)
    finally:
        env.pop('SARVAM_API_KEY', None)
        try:
            close_grant()
        finally:
            stop_child(app)


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--check', action='store_true', help='Keyless preflight using a disposable ledger copy; no live grant or client.')
    group.add_argument('--stop', action='store_true', help="Request shutdown of this launcher's child only.")
    args = parser.parse_args()
    try:
        if args.stop:
            shared.private_directory(PRIVATE); shared.private_file(PRIVATE / 'attempted')
            shared.write_json(PRIVATE / 'stop-requested', {'stop': True}, exclusive=True)
            print('Stop requested for Days Retold only. No other process was signalled.'); return
        config = load_setup(allow_running_parent=args.check)
        if args.check:
            print(f'JOURNAL_UPDATE_READY: multilingual app / explicit Flash / {LIMIT / 1_000_000:.6f} remaining credits from the original 5. Stop the earlier live Terminal before launch. No key, grant or paid request; original ledger unchanged.')
        else:
            run(config)
    except KeyboardInterrupt:
        print('\nStopped. No automatic restart or retry.')
    except EOFError:
        print('DAYS_RETOLD_OWNER_TERMINAL_REQUIRED: run directly in your Terminal.', file=sys.stderr); sys.exit(1)
    except shared.Failure as failure:
        print(str(failure), file=sys.stderr); sys.exit(1)
    except (OSError, KeyError, ValueError, TypeError, subprocess.TimeoutExpired):
        print('DAYS_RETOLD_SETUP_UNAVAILABLE: existing files and reservations were preserved; keep the key private.', file=sys.stderr); sys.exit(1)


if __name__ == '__main__':
    main()
