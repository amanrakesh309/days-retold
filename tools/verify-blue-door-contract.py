#!/usr/bin/env python3
"""Validate fictional stage metadata with the pinned JAR's parser; never start Spring or open a ledger."""
import argparse
import datetime as dt
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent.parent
SOURCE = '''import com.twisteddiary.live.LiveSession;
import com.twisteddiary.budget.Allowance;
import com.twisteddiary.budget.Service;
import java.nio.file.*;
import java.time.Clock;
import java.util.Set;
class BlueDoorContract {
  public static void main(String[] args) throws Exception {
    for (int i=0; i<args.length; i+=3) {
      Path path=Path.of(args[i]);
      LiveSession session=LiveSession.load(path, Clock.systemUTC());
      session.require(Service.STORY);
      if(session.allowance()!=Allowance.INTEGRATION || !session.services().equals(Set.of(Service.STORY))
          || session.absoluteCeiling()!=Long.parseLong(args[i+1]) || session.operationCeiling()!=Long.parseLong(args[i+2]))
        throw new AssertionError("Fictional stage contract mismatch");
      Files.move(path,path.resolveSibling(path.getFileName()+".closed"));
      if(session.active()) throw new AssertionError("Revoked fictional stage remains active");
    }
    System.out.println("BLUE_DOOR_PACKAGED_CONTRACT_PASSED: "+(args.length/3)+" fictional stage grants parsed and revoked; no Spring, key, ledger open or provider client.");
  }
}
'''


def verify(java, retry=False, contract_retry=False):
    if retry and contract_retry:
        raise ValueError('Select one historical or named-detail retry scope')
    filename = 'run-blue-door-contract-retry.py' if contract_retry else 'run-blue-door-retry.py' if retry else 'run-blue-door.py'
    spec = importlib.util.spec_from_file_location('blue_door_contract', ROOT / 'tools' / filename)
    launcher = importlib.util.module_from_spec(spec); spec.loader.exec_module(launcher)
    if retry or contract_retry:
        launcher = launcher.load_engine()
    jar = ROOT / ('runtime/p7-blue-door-contract-fix/candidate.jar' if contract_retry else 'runtime/p7-blue-door-fix/candidate.jar' if retry else 'server/build/libs/twisted-diary.jar')
    payload = jar.read_bytes()
    if jar.is_symlink() or hashlib.sha256(payload).hexdigest() != launcher.ARTIFACT_SHA256:
        raise ValueError('Unverified artifact')
    with tempfile.TemporaryDirectory(prefix='days-retold-blue-door-contract-') as directory:
        temp = Path(directory); temp.chmod(0o700)
        classes = temp / 'classes'; libs = temp / 'lib'; classes.mkdir(); libs.mkdir()
        # Extract the already verified bytes, independent of concurrent builds.
        import io
        with zipfile.ZipFile(io.BytesIO(payload)) as archive:
            for entry in archive.infolist():
                if entry.is_dir(): continue
                if entry.filename.startswith('BOOT-INF/classes/'):
                    target = classes / entry.filename.removeprefix('BOOT-INF/classes/')
                elif entry.filename.startswith('BOOT-INF/lib/') and entry.filename.endswith('.jar'):
                    target = libs / Path(entry.filename).name
                else: continue
                target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(archive.read(entry))
        state = dict(launcher.BASELINE)
        config = {'approved': True, 'pricesConfirmed': True, 'databaseBase': str(temp / 'absent-fictional-ledger'),
                  'anchor': str(temp / 'absent-fictional-anchor'), 'ledgerId': '00000000-0000-0000-0000-000000000001', 'rates': launcher.RATES}
        expiry = (dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=30)).isoformat()
        arguments = []
        for number, bound in enumerate(launcher.BOUNDS, 1):
            progress = {'stage': number, 'stageStart': dict(state), 'overallCeiling': launcher.BASELINE['reserved']+launcher.LIMIT, 'expiresAt': expiry}
            grant = launcher.stage_session(config, progress)
            path = temp / f'fictional-stage-{number}.json'; path.write_text(json.dumps(grant)); path.chmod(0o600)
            arguments.extend([str(path), str(state['reserved']+bound), str(state['operations']+1)])
            state.update(reserved=state['reserved']+bound, operations=state['operations']+1, sequence=state['sequence']+2)
        source = temp / 'BlueDoorContract.java'; source.write_text(SOURCE)
        result = subprocess.run([java, '-cp', str(classes)+os.pathsep+str(libs / '*'), str(source), *arguments], capture_output=True, text=True, timeout=30)
        if result.returncode or not result.stdout.startswith('BLUE_DOOR_PACKAGED_CONTRACT_PASSED:'):
            raise ValueError('Fictional contract check failed')
        if (temp / 'absent-fictional-ledger.mv.db').exists() or (temp / 'absent-fictional-anchor').exists():
            raise ValueError('Unexpected ledger material')
        return result.stdout.strip()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--java', default='java', help='Java 21 executable')
    group = parser.add_mutually_exclusive_group()
    group.add_argument('--retry', action='store_true', help='Check the historical single-stage retry wrapper and candidate using fictional metadata only.')
    group.add_argument('--contract-retry', action='store_true', help='Check the new named-detail single-stage wrapper and candidate using fictional metadata only.')
    args = parser.parse_args()
    try:
        print(verify(args.java, args.retry, args.contract_retry))
    except (OSError, ValueError, subprocess.SubprocessError, zipfile.BadZipFile):
        raise SystemExit('BLUE_DOOR_PACKAGED_CONTRACT_FAILED: no live work was enabled.')
