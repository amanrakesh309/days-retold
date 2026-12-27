#!/usr/bin/env python3
"""Build a fresh source copy without prior outputs or installed node modules."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('--java-home', required=True)
parser.add_argument('--report', default='docs/progress/P5/clean-source-build.json')
args = parser.parse_args()
files = ['AGENTS.md', 'README.md', '.gitignore', '.gitattributes', '.env.example', 'build.gradle',
         'settings.gradle', 'gradle.properties', 'gradlew', 'gradlew.bat']
directories = ['gradle', 'server', 'web', 'contracts', 'fixtures', 'tools', 'docs', 'config']
ignored = shutil.ignore_patterns('build', 'dist', 'node_modules', '.browsers', '.playwright',
                                'test-results', 'playwright-report', 'coverage', '*.log',
                                '.env', '.env.local', '.env.production')
with tempfile.TemporaryDirectory(prefix='days-retold-clean-', dir='/private/tmp') as directory:
    clean = Path(directory)
    for name in files:
        shutil.copy2(root / name, clean / name)
    for name in directories:
        shutil.copytree(root / name, clean / name, ignore=ignored)
    command = ['./gradlew', 'clean', 'check', 'bootJar', '--console=plain']
    subprocess.run(['/usr/bin/env', f'JAVA_HOME={args.java_home}',
                    f'GRADLE_USER_HOME={root / ".gradle-user-home"}',
                    f'NPM_CONFIG_CACHE={root / ".npm-cache"}', *command], cwd=clean, check=True)
    jar = clean / 'server/build/libs/twisted-diary.jar'
    result = {'pass': True, 'command': command, 'source': 'fresh temporary source copy',
              'priorBuildOutputs': False, 'priorNodeModules': False,
              'dependencyDownloadCacheReused': True,
              'artifactBytes': jar.stat().st_size,
              'artifactSha256': hashlib.sha256(jar.read_bytes()).hexdigest(),
              'temporaryCopyRemovedAfterBuild': True}
    report = root / args.report
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))
