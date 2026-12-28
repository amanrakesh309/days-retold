import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile


SCRIPT = Path(__file__).with_name('package-p8.py')
DOCUMENTS = ['README.md', 'AGENTS.md', 'docs/Twisted-Diary-Plan.md',
             'docs/Twisted-Diary-Architecture.md', 'docs/Twisted-Diary-UI.md',
             'docs/Twisted-Diary-Codex-Prompts.md',
             *['docs/progress/P8/' + name for name in ['START-HERE.md', 'Demo-script.md',
               'Recording-checklist.md', 'Feedback-note.md', 'Submission-draft.md',
               'Deployment.md', 'Deferred-fixes.md', 'provider-status.json']]]
CLIPS = [('comparison-local-samantha-en-plain-0', 'local-samantha-en', 'plain'),
         ('comparison-local-samantha-en-directed-0', 'local-samantha-en', 'directed'),
         ('comparison-local-daniel-en-directed-0', 'local-daniel-en', 'directed')]


class P8PackageTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(); self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name) / 'source'; self.root.mkdir()
        self.output = Path(self.temporary.name) / 'Days-Retold-P8-offline.zip'
        self.jar = b'fictional packaged artifact'
        self.write('server/build/libs/twisted-diary.jar', self.jar)
        for name in DOCUMENTS: self.write(name, b'Fictional packaging test document.\n')
        self.release = {'artifactSha256': hashlib.sha256(self.jar).hexdigest(), 'profile': 'mock',
                        'fictionalOnly': True, 'paidProviderRequests': 0}
        self.save_release()
        self.manifest = {'clips': []}
        for index, (clip_id, voice, delivery) in enumerate(CLIPS):
            data = ('fictional test bytes ' + str(index)).encode()
            path = 'web/src/assets/sample-audio/' + clip_id + '.wav'; self.write(path, data)
            self.manifest['clips'].append({'id': clip_id, 'fixtureId': 'comparison',
                'passage': 'The Blue Door... it knocked back.', 'exactText': 'The Blue Door... it knocked back.',
                'finalScript': ('<whisper>' if delivery == 'directed' else '') + 'The Blue Door... it knocked back.',
                'voiceId': voice, 'language': 'en-IN', 'delivery': delivery,
                'provider': 'fixture', 'model': 'macos-system-speech', 'codec': 'wav',
                'localPath': path, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest(),
                'approval': {'status': 'approved'}})
        self.save_manifest()

    def write(self, name, content):
        path = self.root / name; path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(content)

    def save_release(self):
        self.write('docs/progress/P8/release-manifest.json', json.dumps(self.release).encode())

    def save_manifest(self):
        self.write('fixtures/approved-audio-manifest.json', json.dumps(self.manifest).encode())

    def run_package(self, *extra):
        return subprocess.run([sys.executable, str(SCRIPT), '--root', str(self.root),
                               '--output', str(self.output), *extra], capture_output=True, text=True)

    def rehearsal(self, **changes):
        video = b'fictional silent video fixture'
        self.write('runtime/p8-demo/Days-Retold-P8-rehearsal.webm', video)
        proof = {'pass': True, 'failure': None, 'verificationOnly': False, 'fictionalOnly': True,
                 'serverProfile': 'mock', 'artifactSha256': self.release['artifactSha256'],
                 'videoSha256': hashlib.sha256(video).hexdigest(), 'paidProviderRequests': 0,
                 'fixtureStoryRequests': 2, 'initialChapterCount': 1, 'finalChapterCount': 2, 'acceptanceClicks': 1,
                 'originalsPreserved': True, 'unrelatedEntryPreserved': True, 'sampleBookPreserved': True,
                 'externalRequests': [], 'unexpectedWrites': [], 'browserErrors': [],
                 'durationSeconds': 90, 'width': 1280, 'height': 900, 'codec': 'vp9', 'hasAudio': False,
                 **changes}
        self.write('docs/progress/P8/rehearsal-verification.json', json.dumps(proof).encode())

    def test_verified_silent_rehearsal_is_included_and_honestly_labelled(self):
        self.rehearsal()
        result = self.run_package('--include-rehearsal')
        self.assertEqual(0, result.returncode, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            self.assertIn('Days-Retold-P8-rehearsal.webm', archive.namelist())
            self.assertEqual('SILENT_FICTIONAL_REHEARSAL_NOT_A_LIVE_PROVIDER_DEMO', json.loads(archive.read('manifest.json'))['recordingStatus'])

    def test_unverified_or_private_recording_metadata_cannot_enter_a_bundle(self):
        for changes in [{'verificationOnly': True}, {'paidProviderRequests': False},
                        {'originalsPreserved': False}, {'privateDiary': 'fictional private marker'},
                        {'videoSha256': '0' * 64}]:
            self.rehearsal(**changes)
            with self.subTest(changes=changes):
                self.output.unlink(missing_ok=True)
                result = self.run_package('--include-rehearsal')
                self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_RECORDING_INVALID', result.stderr)
                self.assertNotIn('fictional private marker', result.stderr); self.assertFalse(self.output.exists())

    def test_bundle_contains_only_named_documents_and_verified_local_clips(self):
        for name in ['.env', 'runtime/operator.properties', 'runtime/spending.mv.db',
                     'private-diary.txt', '.git/config', 'docs/progress/unapproved-social-draft.md']:
            self.write(name, b'fictional private marker must stay outside the bundle')
        result = self.run_package()
        self.assertEqual(0, result.returncode, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            names = archive.namelist()
            self.assertIn('START-HERE.md', names); self.assertIn('twisted-diary.jar', names)
            self.assertEqual(self.jar, archive.read('twisted-diary.jar'))
            self.assertEqual(3, len([name for name in names if name.startswith('comparison/') and name.endswith('.wav')]))
            self.assertFalse(any('operator' in name or '.env' in name or 'private-diary' in name or '.git/' in name for name in names))
            self.assertNotIn('docs/progress/unapproved-social-draft.md', names)
            metadata = json.loads(archive.read('manifest.json'))
            self.assertEqual('mock', metadata['profile']); self.assertEqual(0, metadata['paidProviderRequests'])
            self.assertEqual('NOT_INCLUDED', metadata['recordingStatus'])
            for name, digest in metadata['files'].items():
                self.assertEqual(digest, hashlib.sha256(archive.read(name)).hexdigest(), name)
            self.assertFalse(any(b'fictional private marker' in archive.read(name) for name in names))

    def test_changed_jar_fails_before_creating_a_bundle(self):
        self.write('server/build/libs/twisted-diary.jar', b'changed artifact')
        result = self.run_package()
        self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_JAR_MISMATCH', result.stderr)
        self.assertFalse(self.output.exists())

    def test_frozen_p8_jar_leaves_the_shared_build_untouched(self):
        self.write('runtime/p8-demo/twisted-diary.jar', self.jar)
        self.write('server/build/libs/twisted-diary.jar', b'another thread build')
        self.release['artifactPath'] = 'runtime/p8-demo/twisted-diary.jar'; self.save_release()
        result = self.run_package()
        self.assertEqual(0, result.returncode, result.stderr)
        with zipfile.ZipFile(self.output) as archive: self.assertEqual(self.jar, archive.read('twisted-diary.jar'))
        self.assertEqual(b'another thread build', (self.root / 'server/build/libs/twisted-diary.jar').read_bytes())

    def test_release_cannot_select_an_arbitrary_private_artifact_path(self):
        self.write('.env', self.jar)
        self.release['artifactPath'] = '.env'; self.save_release()
        result = self.run_package()
        self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_RELEASE_INVALID', result.stderr)
        self.assertFalse(self.output.exists())

    def test_changed_or_unapproved_clip_cannot_enter_a_bundle(self):
        original = self.manifest['clips'][0].copy()
        for field, value in [('sha256', '0' * 64), ('approval', {'status': 'unapproved'})]:
            self.manifest['clips'][0] = {**original, field: value}; self.save_manifest()
            with self.subTest(field=field):
                result = self.run_package()
                self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_CLIP_INVALID', result.stderr)
                self.assertFalse(self.output.exists())

    def test_symlink_document_is_rejected_without_copying_its_target(self):
        self.write('.env', b'fictional private target')
        document = self.root / 'README.md'; document.unlink(); document.symlink_to(self.root / '.env')
        result = self.run_package()
        self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_SOURCE_INVALID', result.stderr)
        self.assertNotIn('fictional private target', result.stderr); self.assertFalse(self.output.exists())

    def test_existing_destination_is_not_overwritten(self):
        self.output.write_bytes(b'existing owner artifact')
        result = self.run_package()
        self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_DESTINATION_EXISTS', result.stderr)
        self.assertEqual(b'existing owner artifact', self.output.read_bytes())

    def test_only_a_fictional_mock_release_can_be_packaged(self):
        original = self.release.copy()
        for field, value in [('profile', 'sarvam'), ('fictionalOnly', False), ('paidProviderRequests', 1)]:
            self.release = {**original, field: value}; self.save_release()
            with self.subTest(field=field):
                result = self.run_package()
                self.assertEqual(1, result.returncode); self.assertIn('P8_PACKAGE_RELEASE_INVALID', result.stderr)
                self.assertFalse(self.output.exists())


if __name__ == '__main__': unittest.main()
