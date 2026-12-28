#!/usr/bin/env python3
"""Build a keyless, fictional P8 demonstration bundle from explicit release inputs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DOCUMENTS = ['README.md', 'AGENTS.md', 'docs/Twisted-Diary-Plan.md',
             'docs/Twisted-Diary-Architecture.md', 'docs/Twisted-Diary-UI.md',
             'docs/Twisted-Diary-Codex-Prompts.md',
             *['docs/progress/P8/' + name for name in ['Demo-script.md', 'Recording-checklist.md',
               'Feedback-note.md', 'Submission-draft.md', 'Deployment.md', 'Deferred-fixes.md',
               'provider-status.json', 'release-manifest.json']]]
CLIPS = [('comparison-local-samantha-en-plain-0', 'local-samantha-en', 'plain'),
         ('comparison-local-samantha-en-directed-0', 'local-samantha-en', 'directed'),
         ('comparison-local-daniel-en-directed-0', 'local-daniel-en', 'directed')]
RECORDING_FIELDS = {'pass', 'failure', 'verificationOnly', 'fictionalOnly', 'artifactSha256',
    'serverProfile', 'paidProviderRequests', 'fixtureStoryRequests', 'requests', 'unexpectedWrites',
    'externalRequests', 'browserErrors', 'initialChapterCount', 'finalChapterCount', 'acceptanceClicks',
    'originalsPreserved', 'unrelatedEntryPreserved', 'sampleBookPreserved', 'preparationFixtureStoryRequests',
    'physicalMicrophoneUsed', 'transcriptionClaim', 'liveProviderClaim', 'playback', 'stages',
    'videoFile', 'videoSha256', 'durationSeconds', 'width', 'height', 'codec', 'hasAudio', 'audioDisclosure'}


class PackageFailure(Exception):
    pass


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source_bytes(root, name):
    relative = Path(name)
    if relative.is_absolute() or '..' in relative.parts:
        raise PackageFailure('P8_PACKAGE_SOURCE_INVALID')
    path = root
    for part in relative.parts:
        path /= part
        if path.is_symlink():
            raise PackageFailure('P8_PACKAGE_SOURCE_INVALID')
    if not path.is_file():
        raise PackageFailure('P8_PACKAGE_SOURCE_INVALID')
    return path.read_bytes()


def package(root, destination, include_rehearsal=False):
    if destination.exists() or destination.is_symlink():
        raise PackageFailure('P8_PACKAGE_DESTINATION_EXISTS')
    release = json.loads(source_bytes(root, 'docs/progress/P8/release-manifest.json'))
    if (release.get('profile') != 'mock' or release.get('fictionalOnly') is not True
            or type(release.get('paidProviderRequests')) is not int or release['paidProviderRequests'] != 0):
        raise PackageFailure('P8_PACKAGE_RELEASE_INVALID')
    artifact_path = release.get('artifactPath', 'server/build/libs/twisted-diary.jar')
    if artifact_path not in ['server/build/libs/twisted-diary.jar', 'runtime/p8-demo/twisted-diary.jar']:
        raise PackageFailure('P8_PACKAGE_RELEASE_INVALID')
    jar = source_bytes(root, artifact_path)
    if digest(jar) != release.get('artifactSha256'):
        raise PackageFailure('P8_PACKAGE_JAR_MISMATCH')
    files = {name: source_bytes(root, name) for name in DOCUMENTS}
    files['START-HERE.md'] = source_bytes(root, 'docs/progress/P8/START-HERE.md')
    files['twisted-diary.jar'] = jar
    approved = json.loads(source_bytes(root, 'fixtures/approved-audio-manifest.json'))
    selected = []
    for clip_id, voice, delivery in CLIPS:
        matches = [clip for clip in approved['clips'] if clip.get('id') == clip_id]
        if len(matches) != 1:
            raise PackageFailure('P8_PACKAGE_CLIP_INVALID')
        clip = matches[0]
        expected_path = 'web/src/assets/sample-audio/' + clip_id + '.wav'
        if (clip.get('approval', {}).get('status') != 'approved' or clip.get('fixtureId') != 'comparison'
                or clip.get('provider') != 'fixture' or clip.get('model') != 'macos-system-speech'
                or clip.get('voiceId') != voice or clip.get('language') != 'en-IN'
                or clip.get('delivery') != delivery or clip.get('codec') != 'wav'
                or clip.get('localPath') != expected_path
                or clip.get('passage') != 'The Blue Door... it knocked back.'
                or clip.get('exactText') != 'The Blue Door... it knocked back.'
                or clip.get('finalScript') != ('<whisper>' if delivery == 'directed' else '') + 'The Blue Door... it knocked back.'):
            raise PackageFailure('P8_PACKAGE_CLIP_INVALID')
        data = source_bytes(root, expected_path)
        if digest(data) != clip.get('sha256') or len(data) != clip.get('bytes'):
            raise PackageFailure('P8_PACKAGE_CLIP_INVALID')
        files['comparison/' + clip_id + '.wav'] = data
        selected.append(clip)
    files['comparison/manifest.json'] = (json.dumps({'status': 'RECORDED_LOCAL_SYSTEM_SPEECH_NOT_SARVAM_OR_BULBUL',
        'clips': selected}, indent=2) + '\n').encode()
    recording_status = 'NOT_INCLUDED'
    if include_rehearsal:
        proof = json.loads(source_bytes(root, 'docs/progress/P8/rehearsal-verification.json'))
        video = source_bytes(root, 'runtime/p8-demo/Days-Retold-P8-rehearsal.webm')
        counts = ['paidProviderRequests', 'fixtureStoryRequests', 'initialChapterCount', 'finalChapterCount', 'acceptanceClicks']
        if (not set(proof).issubset(RECORDING_FIELDS)
                or proof.get('pass') is not True or proof.get('failure') is not None
                or proof.get('verificationOnly') is not False or proof.get('fictionalOnly') is not True
                or proof.get('serverProfile') != 'mock' or any(type(proof.get(key)) is not int for key in counts)
                or proof['paidProviderRequests'] != 0 or proof['fixtureStoryRequests'] != 2
                or proof['finalChapterCount'] != proof['initialChapterCount'] + 1 or proof['acceptanceClicks'] != 1
                or any(proof.get(key) is not True for key in ['originalsPreserved', 'unrelatedEntryPreserved', 'sampleBookPreserved'])
                or any(proof.get(key) != [] for key in ['externalRequests', 'unexpectedWrites', 'browserErrors'])
                or proof.get('artifactSha256') != release['artifactSha256'] or proof.get('videoSha256') != digest(video)
                or proof.get('hasAudio') is not False or proof.get('width') != 1280 or proof.get('height') != 900
                or proof.get('codec') != 'vp9' or type(proof.get('durationSeconds')) not in [int, float]
                or not 89 <= proof['durationSeconds'] <= 91):
            raise PackageFailure('P8_PACKAGE_RECORDING_INVALID')
        files['Days-Retold-P8-rehearsal.webm'] = video
        files['docs/progress/P8/rehearsal-verification.json'] = (json.dumps(proof, indent=2) + '\n').encode()
        recording_status = 'SILENT_FICTIONAL_REHEARSAL_NOT_A_LIVE_PROVIDER_DEMO'
    metadata = {'product': 'Days Retold', 'tagline': 'Your days, another way.', 'profile': 'mock',
        'fictionalOnly': True, 'paidProviderRequests': 0, 'artifactSha256': release['artifactSha256'],
        'recordingStatus': recording_status, 'files': {name: digest(data) for name, data in sorted(files.items())}}
    files['manifest.json'] = (json.dumps(metadata, indent=2) + '\n').encode()
    destination.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, 'wb') as output, zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
            for name, data in sorted(files.items()):
                info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o100644 << 16
                archive.writestr(info, data)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return {'status': 'P8_PACKAGE_READY', 'files': len(files), 'artifactSha256': release['artifactSha256'],
            'archiveSha256': digest(destination.read_bytes()), 'bytes': destination.stat().st_size,
            'recordingStatus': recording_status, 'paidProviderRequests': 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--output', type=Path, default=ROOT / 'runtime/p8-demo/Days-Retold-P8-offline.zip')
    parser.add_argument('--include-rehearsal', action='store_true')
    args = parser.parse_args()
    try:
        print(json.dumps(package(args.root.resolve(), args.output, args.include_rehearsal), indent=2))
    except PackageFailure as error:
        print(str(error), file=sys.stderr); sys.exit(1)
    except (OSError, ValueError, KeyError, TypeError):
        print('P8_PACKAGE_INPUT_UNAVAILABLE', file=sys.stderr); sys.exit(1)


if __name__ == '__main__': main()
