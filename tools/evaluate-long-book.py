#!/usr/bin/env python3
"""Fictional 5/10-entry quality worksheet against the exact loopback local model.

This simulates memory decisions in an isolated harness; browser/Dexie behaviour is
covered separately. Nothing here enables Sarvam, accepts a writer's chapter or retries.
"""
import argparse
import http.cookiejar
import json
import re
from pathlib import Path
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = json.loads((ROOT / 'fixtures/ten-day-book.json').read_text())
LOCAL_MODELS = json.loads((ROOT / 'contracts/local-story-models.json').read_text())


class NoRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RuntimeError('Redirects are disabled for this loopback-only evaluation.')


def loopback_origin(value):
    url = urllib.parse.urlsplit(value)
    if (url.scheme != 'http' or url.hostname != '127.0.0.1' or not url.port
            or url.username or url.password or url.path not in ('', '/') or url.query or url.fragment):
        raise ValueError('Use an explicit http://127.0.0.1:<port> origin.')
    return value.rstrip('/')


class Loopback:
    def __init__(self):
        self.opener = urllib.request.build_opener(
            urllib.request.ProxyHandler({}), NoRedirects(),
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def __call__(self, origin, path, body=None, headers=None):
        loopback_origin(origin)
        if not path.startswith('/') or path.startswith('//'):
            raise ValueError('Only a fixed relative loopback path is allowed.')
        request = urllib.request.Request(origin + path,
            data=json.dumps(body, ensure_ascii=False).encode() if body is not None else None,
            headers={'Accept': 'application/json', 'Content-Type': 'application/json', **(headers or {})})
        try:
            with self.opener.open(request, timeout=65) as response:
                return json.load(response), response.headers
        except urllib.error.HTTPError as error:
            # Keep only the application's safe error code, never a response body or prose.
            code = None
            try:
                candidate = json.load(error).get('code')
                if isinstance(candidate, str) and candidate.replace('_', '').isalpha() and candidate.isupper():
                    code = candidate
            except (ValueError, AttributeError):
                pass
            raise RuntimeError(f'Local application returned HTTP {error.code}' + (f' ({code}).' if code else '.')) from None


def reviewed_context(row, memory, chapters, continuity=False):
    context = {'setting': FIXTURE['world']}
    if memory:
        context.update({key: memory[key] for key in ('alias', 'facts', 'recap')})
        if memory['thread']:
            context['thread'] = memory['thread']
        if continuity:
            if chapters:
                context['lastSceneEnding'] = scene_ending(chapters[-1]['response']['scene'])
            context['recentChapters'] = [{'title': c['response']['title'], 'opening': opening_excerpt(c['response']['scene'])} for c in chapters[-3:]]
            if memory.get('resolvedThreads'):
                context['resolvedThreads'] = memory['resolvedThreads']
    if row['detail']:
        context['requiredDetail'] = {key: row['detail'][key] for key in ('kind', 'name')}
    return context


def scene_ending(scene):
    sentences = re.findall(r'''[^.!?।॥]+(?:[.!?।॥]+[”’"']*|$)''', scene.strip())
    ending = next((sentence.strip() for sentence in reversed(sentences) if sentence.strip()), scene.strip())
    return ending[-160:]


def simulated_approval(proposal, memory, row, continuity=False):
    if row['detail'] and any((proposal.get('detail') or {}).get(key) != row['detail'][key] for key in ('kind', 'name')):
        raise RuntimeError('The requested named detail was missing. No replacement fact was invented.')
    if memory is None:
        if not proposal.get('alias') or not proposal.get('bookTitle'):
            raise RuntimeError('The first response lacked a usable identity. No identity was invented.')
        memory = {'alias': proposal['alias'], 'bookTitle': proposal['bookTitle'], 'facts': []}
    facts = [dict(fact) for fact in memory['facts']]
    # Keep only the fixture's explicitly selected detail; apply its deliberate replacement.
    if row['detail']:
        detail = proposal['detail']
        matching = next((i for i, fact in enumerate(facts)
                         if (fact['kind'], fact['name']) == (detail['kind'], detail['name'])), None)
        if row.get('replaceName'):
            matching = next(i for i, fact in enumerate(facts) if fact['name'] == row['replaceName'])
        if matching is None:
            if len(facts) >= 3:
                raise RuntimeError('The selected memory would exceed three details.')
            facts.append(detail)
        else:
            facts[matching] = detail
    resolved = list(memory.get('resolvedThreads', []))
    if continuity and proposal.get('resolvesPreviousThread') and memory.get('thread'):
        if memory['thread'] not in resolved:
            resolved.append(memory['thread'])
    memory = {**memory, 'facts': facts, 'recap': proposal['recap'], 'thread': proposal.get('thread'),
              **({'resolvedThreads': resolved[-3:]} if resolved else {})}
    return memory


def evaluate(base, ollama, count, call, progress=None, previous=None, selected_model=LOCAL_MODELS['defaultModel'], continuity=False):
    base, ollama = loopback_origin(base), loopback_origin(ollama)
    if count not in (5, 10):
        raise ValueError('Choose 5 or 10 fictional entries.')
    if selected_model not in LOCAL_MODELS['models']:
        raise ValueError('Choose an explicitly approved local story model.')
    report = {'status': 'blocked', 'model': selected_model, 'fictionalOnly': True,
              'memoryAcceptance': 'simulated by evaluation harness, not writer approval',
              'paidProviderRequests': 0, 'automaticRetries': 0, 'storyRequests': 0,
              'qualityVerified': False, 'chapters': [], 'failure': None}
    report['continuityMemory'] = continuity
    if previous is not None:
        if (not previous.get('fictionalOnly') or previous.get('model') != selected_model or previous.get('continuityMemory', False) != continuity
                or len(previous.get('chapters', [])) >= count):
            raise ValueError('Resume only an incomplete fictional evaluation of the same selected model.')
        report = json.loads(json.dumps(previous))
        for index, chapter in enumerate(report['chapters']):
            if chapter['request']['excerpt'] != FIXTURE['entries'][index]['original'] or chapter['sourceDate'] != FIXTURE['entries'][index]['date']:
                raise ValueError('The completed chapters do not match this fictional evaluation.')
        report.setdefault('manualResumptions', []).append({
            'completedChapters': len(report['chapters']), 'requestsSoFar': report['storyRequests'],
            'priorFailure': report['failure'],
        })
        report['failure'] = None
        report['status'] = 'blocked'
    try:
        tags, _ = call(ollama, '/api/tags')
        model = next((model for model in tags.get('models', []) if model.get('name') == selected_model), None)
        if not model:
            raise RuntimeError('The selected local model is not installed. No story was requested.')
        if report.get('modelDigest') and report['modelDigest'] != model.get('digest'):
            raise RuntimeError('The installed model changed. Do not continue the same evaluation.')
        report['modelDigest'] = model.get('digest')
        caps, _ = call(base, '/api/v1/capabilities')
        if (caps.get('serverProfile') != 'local' or caps.get('mode') != 'local'
                or caps.get('story', {}).get('provider') != 'ollama'
                or caps.get('story', {}).get('model') != selected_model
                or not caps.get('story', {}).get('available')
                or 'stories' not in caps.get('allowedOperations', []) or not caps.get('csrfToken')):
            raise RuntimeError('A ready local-profile application with the exact selected model is required. No story was requested.')
        report['status'] = 'running'
        completed = len(report['chapters'])
        memory = report['chapters'][-1]['simulatedApprovedMemory'] if completed else None
        for index, row in enumerate(FIXTURE['entries'][:count]):
            if index < completed:
                continue
            context = reviewed_context(row, memory, report['chapters'], continuity)
            body = {'excerpt': row['original'], 'style': 'fantasy', 'language': 'en-IN', 'context': context}
            headers = {'X-CSRF-TOKEN': caps['csrfToken'], 'Origin': base,
                       'X-Expected-Mode': 'local', 'Idempotency-Key': str(uuid.uuid4())}
            report['storyRequests'] += 1
            started = time.monotonic()
            story, response_headers = call(base, '/api/v1/stories', body, headers)
            if response_headers.get('X-Provider') != 'ollama' or response_headers.get('X-Model') != selected_model:
                raise RuntimeError('Unexpected provider metadata. Evaluation stopped without a retry.')
            proposal = story.get('proposal')
            if not isinstance(proposal, dict) or not story.get('scene') or not proposal.get('recap', '').strip():
                raise RuntimeError('The model did not return usable scene/memory fields. No repair was attempted.')
            memory = simulated_approval(proposal, memory, row, continuity)
            report['chapters'].append({'number': index + 1, 'sourceDate': row['date'],
                'requestBytes': len(json.dumps(body, ensure_ascii=False).encode()),
                'seconds': round(time.monotonic() - started, 2), 'request': body, 'response': story,
                'simulatedApprovedMemory': memory,
                'review': {key: None for key in ('faithfulness_1_to_5', 'continuity_1_to_5', 'progression_1_to_5', 'prose_1_to_5', 'notes')}})
            if progress:
                progress(report)
        report['status'] = 'awaiting-human-quality-review'
    except Exception as error:
        # Do not include transport/provider bodies, credentials or traceback text.
        report['status'] = 'blocked'
        report['failure'] = str(error) if type(error) is RuntimeError else 'The local evaluation stopped. Check the isolated local application; no automatic retry was made.'
    return report


def opening_excerpt(scene):
    import re
    match = re.match(r'^.*?[.!?।॥][”\'"’]*(?=\s|$)', scene)
    return (match.group(0) if match else scene)[:160]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:18842')
    parser.add_argument('--ollama', default='http://127.0.0.1:11434')
    parser.add_argument('--entries', type=int, choices=[5, 10], default=10)
    parser.add_argument('--model', choices=LOCAL_MODELS['models'], default=LOCAL_MODELS['defaultModel'])
    parser.add_argument('--continuity', action='store_true', help='Use rolling state, three accepted opening excerpts and recent resolved threads.')
    parser.add_argument('--report', default='docs/progress/Beta-continuity/local-model-evaluation.json')
    parser.add_argument('--resume', type=Path, help='Explicitly resume an incomplete fictional run; retain completed chapters and failure history.')
    args = parser.parse_args()
    output = Path(args.report); output.parent.mkdir(parents=True, exist_ok=True)
    def checkpoint(report):
        output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        chapter = report['chapters'][-1]
        print(json.dumps({'completedChapter': chapter['number'], 'seconds': chapter['seconds'],
                          'requestBytes': chapter['requestBytes']}), flush=True)
    previous = json.loads(args.resume.read_text()) if args.resume else None
    report = evaluate(args.base, args.ollama, args.entries, Loopback(), checkpoint, previous, args.model, args.continuity)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({key: report[key] for key in ('status', 'failure', 'storyRequests', 'qualityVerified', 'paidProviderRequests')}))
    return 0 if report['status'] == 'awaiting-human-quality-review' else 1


if __name__ == '__main__':
    raise SystemExit(main())
