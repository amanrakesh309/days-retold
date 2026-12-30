import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('evaluation', Path(__file__).with_name('evaluate-long-book.py'))
module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)


class EvaluationTest(unittest.TestCase):
    def test_rejects_non_loopback_and_redirect_target_origins_before_transport(self):
        for origin in ['https://api.sarvam.ai', 'http://localhost:8087', 'http://127.0.0.1:8087/path', 'http://user:pass@127.0.0.1:8087', 'http://127.0.0.1:8087?host=other']:
            with self.subTest(origin=origin), self.assertRaises(ValueError):
                module.loopback_origin(origin)

    def test_missing_exact_model_makes_no_story_or_application_request(self):
        requests = []
        def call(origin, path, *args):
            requests.append(path)
            return {'models': [{'name': 'a-different-model'}]}, {}
        report = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 10, call)
        self.assertEqual(requests, ['/api/tags'])
        self.assertEqual(report['storyRequests'], 0)
        self.assertEqual(report['status'], 'blocked')

    def test_ready_application_must_be_local_and_failure_never_retries(self):
        for mode in ['mock', 'sarvam', 'restricted', 'local']:
            requests = []
            def call(origin, path, body=None, headers=None):
                requests.append(path)
                if path == '/api/tags':
                    return {'models': [{'name': 'qwen3:8b'}]}, {}
                if path == '/api/v1/capabilities':
                    return {'serverProfile': mode, 'mode': mode, 'story': {'provider': 'ollama', 'model': 'qwen3:8b', 'available': True}, 'allowedOperations': ['stories'], 'csrfToken': 'fictional-token'}, {}
                raise TimeoutError()
            report = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 10, call)
            self.assertEqual(report['status'], 'blocked')
            self.assertEqual(requests.count('/api/v1/stories'), 1 if mode == 'local' else 0)
            self.assertEqual(report['automaticRetries'], 0)

    def test_fictional_five_and_ten_entry_worksheets_keep_three_facts_and_request_human_review(self):
        for count in [5, 10]:
            bodies = []
            def call(origin, path, body=None, headers=None):
                if path == '/api/tags':
                    return {'models': [{'name': 'qwen3:8b'}]}, {}
                if path == '/api/v1/capabilities':
                    return {'serverProfile': 'local', 'mode': 'local', 'story': {'provider': 'ollama', 'model': 'qwen3:8b', 'available': True}, 'allowedOperations': ['stories'], 'csrfToken': 'fictional-token'}, {}
                index = len(bodies); bodies.append(body)
                row = module.FIXTURE['entries'][index]
                return {'scene': row['scene'], 'proposal': {'alias': module.FIXTURE['alias'] if not index else None, 'bookTitle': module.FIXTURE['bookTitle'] if not index else None, 'detail': row['detail'], 'recap': row['recap'], 'thread': row['thread']}}, {'X-Provider': 'ollama', 'X-Model': 'qwen3:8b'}
            checkpoints = []
            report = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', count, call,
                                     lambda result: checkpoints.append(len(result['chapters'])))
            self.assertEqual(report['status'], 'awaiting-human-quality-review')
            self.assertEqual(len(report['chapters']), count)
            self.assertFalse(report['qualityVerified'])
            self.assertEqual([fact['name'] for fact in report['chapters'][-1]['simulatedApprovedMemory']['facts']], ['Blue Door', 'Lantern', 'Bell Tower'])
            self.assertTrue(all(len(body['context'].get('facts', [])) <= 3 for body in bodies))
            self.assertEqual(bodies[1]['context']['recap'], module.FIXTURE['entries'][0]['recap'])
            self.assertEqual(checkpoints, list(range(1, count + 1)))

    def test_explicit_resume_preserves_completed_text_and_counts_the_failed_attempt(self):
        requests = []
        fail_second = True
        def call(origin, path, body=None, headers=None):
            if path == '/api/tags':
                return {'models': [{'name': 'qwen3:8b', 'digest': 'fictional-digest'}]}, {}
            if path == '/api/v1/capabilities':
                return {'serverProfile': 'local', 'mode': 'local', 'story': {'provider': 'ollama', 'model': 'qwen3:8b', 'available': True}, 'allowedOperations': ['stories'], 'csrfToken': 'fictional-token'}, {}
            index = next(i for i, row in enumerate(module.FIXTURE['entries']) if row['original'] == body['excerpt'])
            requests.append(index)
            if index == 1 and fail_second:
                raise TimeoutError()
            row = module.FIXTURE['entries'][index]
            return {'scene': row['scene'], 'proposal': {'alias': module.FIXTURE['alias'] if not index else None, 'bookTitle': module.FIXTURE['bookTitle'] if not index else None, 'detail': row['detail'], 'recap': row['recap'], 'thread': row['thread']}}, {'X-Provider': 'ollama', 'X-Model': 'qwen3:8b'}
        partial = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 5, call)
        self.assertEqual(partial['status'], 'blocked')
        self.assertEqual(requests, [0, 1])
        fail_second = False
        final = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 5, call, previous=partial)
        self.assertEqual(final['status'], 'awaiting-human-quality-review')
        self.assertEqual(final['chapters'][0], partial['chapters'][0])
        self.assertEqual(requests, [0, 1, 1, 2, 3, 4])
        self.assertEqual(final['storyRequests'], 6)
        self.assertEqual(len(partial['chapters']), 1)
        self.assertEqual(final['manualResumptions'][0]['completedChapters'], 1)

    def test_resume_rejects_nonfiction_and_mismatched_inputs_before_transport(self):
        for previous in [{'fictionalOnly': False, 'model': 'qwen3:8b', 'chapters': []},
                         {'fictionalOnly': True, 'model': 'qwen3:8b', 'chapters': [{'sourceDate': '2026-12-10', 'request': {'excerpt': 'Wrong test material.'}}]}]:
            with self.assertRaises(ValueError):
                module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 5, lambda *args: self.fail('No transport permitted.'), previous=previous)

    def test_explicit_alternatives_require_their_exact_model_metadata(self):
        for selected in module.LOCAL_MODELS['models'][1:]:
            bodies = []
            def call(origin, path, body=None, headers=None):
                if path == '/api/tags':
                    return {'models': [{'name': selected, 'digest': 'fictional-selected-digest'}]}, {}
                if path == '/api/v1/capabilities':
                    return {'serverProfile': 'local', 'mode': 'local', 'story': {'provider': 'ollama', 'model': selected, 'available': True}, 'allowedOperations': ['stories'], 'csrfToken': 'fictional-token'}, {}
                index = len(bodies); bodies.append(body)
                row = module.FIXTURE['entries'][index]
                return {'scene': row['scene'], 'proposal': {'alias': module.FIXTURE['alias'] if not index else None, 'bookTitle': module.FIXTURE['bookTitle'] if not index else None, 'detail': row['detail'], 'recap': row['recap'], 'thread': row['thread']}}, {'X-Provider': 'ollama', 'X-Model': selected}
            result = module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 10, call, selected_model=selected)
            self.assertEqual(result['status'], 'awaiting-human-quality-review')
            self.assertEqual(result['model'], selected)
            self.assertEqual(len(result['chapters']), 10)
            self.assertTrue(all('model' not in body for body in bodies))
        with self.assertRaises(ValueError):
            module.evaluate('http://127.0.0.1:18842', 'http://127.0.0.1:11434', 10,
                            lambda *args: self.fail('Unknown models must not dispatch.'), selected_model='unknown:cloud')

    def test_continuity_packet_uses_only_three_accepted_openings_and_closed_questions(self):
        bodies = []
        def call(origin, path, body=None, headers=None):
            if path == '/api/tags':
                return {'models': [{'name': 'muse-glimmer-1.5:30b'}]}, {}
            if path == '/api/v1/capabilities':
                return {'serverProfile': 'local', 'mode': 'local', 'story': {'provider': 'ollama', 'model': 'muse-glimmer-1.5:30b', 'available': True}, 'allowedOperations': ['stories'], 'csrfToken': 'fictional-token'}, {}
            index = len(bodies); bodies.append(body); row = module.FIXTURE['entries'][index]
            return {'title': row['title'], 'scene': row['scene'], 'proposal': {
                'alias': module.FIXTURE['alias'] if not index else None,
                'bookTitle': module.FIXTURE['bookTitle'] if not index else None,
                'detail': row['detail'], 'recap': row['recap'], 'thread': row['thread'],
                'resolvesPreviousThread': bool(index),
            }}, {'X-Provider': 'ollama', 'X-Model': 'muse-glimmer-1.5:30b'}
        report = module.evaluate('http://127.0.0.1:18861', 'http://127.0.0.1:11434', 10, call,
                                 selected_model='muse-glimmer-1.5:30b', continuity=True)
        self.assertEqual(report['status'], 'awaiting-human-quality-review')
        self.assertNotIn('recentChapters', bodies[0]['context'])
        self.assertEqual([c['title'] for c in bodies[-1]['context']['recentChapters']],
                         [r['title'] for r in module.FIXTURE['entries'][6:9]])
        self.assertTrue(all(len(c['opening']) <= 160 for body in bodies for c in body['context'].get('recentChapters', [])))
        self.assertEqual(report['chapters'][-1]['simulatedApprovedMemory']['resolvedThreads'],
                         [r['thread'] for r in module.FIXTURE['entries'][6:9]])
        self.assertTrue(all(len(body['context'].get('resolvedThreads', [])) <= 3 for body in bodies))
        with self.assertRaises(ValueError):
            module.evaluate('http://127.0.0.1:18861', 'http://127.0.0.1:11434', 10,
                            lambda *args: self.fail('Cannot mix memory protocols.'), previous={**report, 'chapters': report['chapters'][:2]},
                            selected_model='muse-glimmer-1.5:30b', continuity=False)


class EndingTest(unittest.TestCase):
    def test_exact_bounded_current_ending(self):
        self.assertEqual(module.scene_ending('The door opened. It stayed open.'), 'It stayed open.')
        self.assertEqual(module.scene_ending('एक दृश्य। दरवाज़ा खुला रहा।'), 'दरवाज़ा खुला रहा।')
        self.assertEqual(module.scene_ending('😀' * 170), '😀' * 160)

if __name__ == '__main__':
    unittest.main()
