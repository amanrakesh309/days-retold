import contextlib
import copy
import importlib.util
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('sarvam_comparison', Path(__file__).with_name('evaluate-sarvam-book.py'))
module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
PLAN = json.loads((module.OUTPUT / 'initial-approved-plan.json').read_text())


def caps(profile='sarvam', operations=None):
    return {'serverProfile': profile, 'mode': profile,
            'allowedOperations': ['stories'] if operations is None else operations,
            'story': {'provider': 'sarvam', 'model': 'sarvam-105b', 'available': True}, 'csrfToken': 'fictional-token'}


def response(index):
    row = module.shared.FIXTURE['entries'][index]
    return {'title': row['title'], 'scene': row['scene'], 'proposal': {
        'bookTitle': module.shared.FIXTURE['bookTitle'] if not index else None,
        'alias': module.shared.FIXTURE['alias'] if not index else None,
        'detail': row['detail'], 'recap': row['recap'], 'thread': row['thread'], 'resolvesPreviousThread': index == 9}}


class ComparisonTest(unittest.TestCase):
    def test_scope_rejected_before_transport(self):
        for changes in [{'approved': False}, {'fictionalOnly': False}, {'services': ['STORY', 'NARRATION']},
                        {'entries': 11}, {'maximumStoryRequests': 11}, {'maximumNewReservedSubunits': 6_000_000},
                        {'model': 'a-different-model'}, {'automaticRetries': 1}, {'fixtureSha256': 'changed'}]:
            with self.subTest(changes=changes), self.assertRaises(module.Failure):
                module.evaluate(module.BASE, {**PLAN, **changes}, lambda *args: self.fail('No transport permitted.'))

    def test_only_authenticated_story_only_paid_caps_are_admitted(self):
        for capability in [caps('mock'), caps('local'), caps('restricted'), caps(operations=['stories', 'narrations']),
                           {**caps(), 'story': {'provider': 'sarvam', 'model': 'another-model', 'available': True}}]:
            requests = []
            def call(base, path, *args):
                requests.append(path); return capability, {}
            result = module.evaluate(module.BASE, PLAN, call)
            self.assertEqual(requests, ['/api/v1/capabilities'])
            self.assertEqual(result['status'], 'blocked'); self.assertEqual(result['paidProviderRequests'], 0)

    def test_same_context_and_simulated_memory_policy_as_muse_for_ten_entries(self):
        paid_bodies, local_bodies = [], []
        def paid(base, path, body=None, headers=None):
            if path.endswith('capabilities'): return caps(), {}
            paid_bodies.append(body); self.assertEqual(headers['X-Expected-Mode'], 'sarvam')
            return response(len(paid_bodies) - 1), {'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b'}
        def local(base, path, body=None, headers=None):
            if path == '/api/tags': return {'models': [{'name': 'muse-glimmer-1.5:30b'}]}, {}
            if path.endswith('capabilities'):
                return {**caps('local'), 'story': {'provider': 'ollama', 'model': 'muse-glimmer-1.5:30b', 'available': True}}, {}
            local_bodies.append(body)
            return response(len(local_bodies) - 1), {'X-Provider': 'ollama', 'X-Model': 'muse-glimmer-1.5:30b'}
        checkpoints = []
        actual = module.evaluate(module.BASE, PLAN, paid, lambda r: checkpoints.append(len(r['chapters'])))
        reference = module.shared.evaluate('http://127.0.0.1:18868', 'http://127.0.0.1:11434', 10, local,
                                           selected_model='muse-glimmer-1.5:30b', continuity=True)
        self.assertEqual(actual['status'], 'awaiting-human-quality-review')
        self.assertEqual(actual['paidProviderRequests'], 10); self.assertEqual(actual['unverifiedPaidAttempts'], 0)
        self.assertEqual(paid_bodies, local_bodies)
        self.assertEqual([c['simulatedApprovedMemory'] for c in actual['chapters']], [c['simulatedApprovedMemory'] for c in reference['chapters']])
        self.assertEqual(checkpoints, list(range(1, 11)))
        self.assertFalse(actual['qualityVerified'])

    def test_transport_failure_stops_without_retry_and_preserves_the_completed_scene(self):
        requests = []
        def call(base, path, body=None, headers=None):
            if path.endswith('capabilities'): return caps(), {}
            requests.append(body)
            if len(requests) == 2: raise TimeoutError('PRIVATE_PROVIDER_BODY')
            return response(0), {'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b'}
        result = module.evaluate(module.BASE, PLAN, call)
        self.assertEqual(len(requests), 2); self.assertEqual(len(result['chapters']), 1)
        self.assertEqual(result['chapters'][0]['response'], response(0))
        self.assertEqual(result['automaticRetries'], 0); self.assertEqual(result['unverifiedPaidAttempts'], 1)
        self.assertNotIn('PRIVATE_PROVIDER_BODY', json.dumps(result))

    def test_failed_simulated_memory_keeps_the_validated_fictional_candidate_separate(self):
        candidate = response(0); candidate['proposal']['alias'] = None
        def call(base, path, *args):
            return (caps(), {}) if path.endswith('capabilities') else (candidate, {'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b'})
        result = module.evaluate(module.BASE, PLAN, call)
        self.assertEqual(result['failure'], 'COMPARISON_MEMORY_APPROVAL_FAILED')
        self.assertEqual(result['chapters'], [])
        self.assertEqual(result['storyRequests'], 1)
        self.assertEqual(result['unacceptedCandidates'][0]['response'], candidate)
        self.assertFalse(result['unacceptedCandidates'][0]['accepted'])

    def test_wrong_provider_metadata_is_not_saved_or_repaired(self):
        def call(base, path, *args):
            return (caps(), {}) if path.endswith('capabilities') else (response(0), {'X-Provider': 'ollama', 'X-Model': 'muse-glimmer-1.5:30b'})
        result = module.evaluate(module.BASE, PLAN, call)
        self.assertEqual(result['storyRequests'], 1); self.assertEqual(result['chapters'], [])
        self.assertEqual(result['failure'], 'COMPARISON_PROVIDER_METADATA_MISMATCH')

    def test_unexpected_error_text_does_not_enter_the_report(self):
        def call(*args): raise RuntimeError('PRIVATE_CREDENTIAL_OR_PROVIDER_TEXT')
        result = module.evaluate(module.BASE, PLAN, call)
        self.assertNotIn('PRIVATE_CREDENTIAL_OR_PROVIDER_TEXT', json.dumps(result))

    def test_explicit_continuation_preserves_chapter_one_and_counts_the_rejection(self):
        plan = json.loads((module.OUTPUT / 'continuation-approved-plan.json').read_text())
        previous = json.loads((module.OUTPUT / 'attempt-one.json').read_text())
        preserved = copy.deepcopy(previous); requests = []
        def call(base, path, body=None, headers=None):
            if path.endswith('capabilities'): return caps(), {}
            index = next(i for i, row in enumerate(module.shared.FIXTURE['entries']) if row['original'] == body['excerpt'])
            requests.append(index)
            return response(index), {'X-Provider': 'sarvam', 'X-Model': 'sarvam-105b'}
        result = module.evaluate(module.BASE, plan, call, previous=previous)
        self.assertEqual(requests, list(range(1, 10)))
        self.assertEqual(len(result['chapters']), 10); self.assertEqual(result['storyRequests'], 11)
        self.assertEqual(result['paidProviderRequests'], 11); self.assertEqual(result['unverifiedPaidAttempts'], 0)
        self.assertEqual(result['chapters'][0], previous['chapters'][0]); self.assertEqual(previous, preserved)
        self.assertTrue(result['manualResumptions'][0]['allReservationsRetained'])

    def test_continuation_without_the_exact_previous_fictional_report_never_transports(self):
        plan = json.loads((module.OUTPUT / 'continuation-approved-plan.json').read_text())
        previous = json.loads((module.OUTPUT / 'attempt-one.json').read_text())
        for prior in [None, {**previous, 'fictionalOnly': False}, {**previous, 'storyRequests': 3}]:
            with self.subTest(prior=prior is None), self.assertRaises(module.Failure):
                module.evaluate(module.BASE, plan, lambda *args: self.fail('No transport allowed.'), previous=prior)

    def test_controlled_sampling_is_explicit_and_prior_holds_cannot_expand_the_ceiling(self):
        plan = json.loads((module.OUTPUT / 'controlled-initial-plan.json').read_text()); bodies = []
        def call(base, path, body=None, headers=None):
            if path.endswith('capabilities'): return caps(), {}
            bodies.append(body); return response(len(bodies)-1), {'X-Provider':'sarvam','X-Model':'sarvam-105b'}
        result = module.evaluate(module.BASE, plan, call)
        self.assertEqual(len(result['chapters']),10); self.assertEqual(result['settings']['temperature'],0.2)
        self.assertIsNone(result['settings']['reasoningEffort'])
        for changes in [{'remainingSessionReservedSubunits':5_000_000},{'temperature':0.45},{'reasoningEffort':'low'}]:
            with self.assertRaises(module.Failure):
                module.evaluate(module.BASE,{**plan,**changes},lambda *args:self.fail('No transport permitted.'))

    def test_rejected_date_is_visible_and_never_becomes_context_for_remaining_dates(self):
        plan = json.loads(module.PLAN.read_text())
        previous = json.loads((module.OUTPUT / plan['previousReport']).read_text()); calls = []
        def call(base, path, body=None, headers=None):
            if path.endswith('capabilities'): return caps(), {}
            index = next(i for i,row in enumerate(module.shared.FIXTURE['entries']) if row['original']==body['excerpt'])
            calls.append((index,body))
            return response(index), {'X-Provider':'sarvam','X-Model':'sarvam-105b'}
        result = module.evaluate(module.BASE,plan,call,previous=previous)
        self.assertEqual([index for index,_ in calls],list(range(4,10)))
        self.assertEqual(calls[0][1]['context']['recap'],previous['chapters'][-1]['simulatedApprovedMemory']['recap'])
        self.assertEqual(result['rejectedEntries'][0]['number'],4)
        self.assertEqual(len(result['chapters']),9); self.assertEqual(result['storyRequests'],10)
        self.assertTrue(result['allTenInputsAttempted']); self.assertFalse(result['completeAcceptedBook'])

    def test_new_continuity_scope_is_pinned_and_cannot_reuse_or_expand_the_old_grant(self):
        plan = {**PLAN, 'scope': 'sarvam-continuity', 'storyComparison': True,
                'temperature': 0.2, 'reasoningEffort': None,
                'continuationInstructionsSha256': module.digest(module.ROOT / 'server/src/main/java/com/twisteddiary/providers/sarvam/SarvamContinuation.java'),
                'contextPolicySha256': module.digest(module.ROOT / 'web/src/domain/story/context.ts'),
                'promptSha256': module.digest(module.ROOT / 'server/src/main/java/com/twisteddiary/providers/sarvam/SarvamPrompt.java')}
        self.assertEqual(module.validate_plan(plan), plan)
        for changes in [{'storyComparison': False}, {'continuationInstructionsSha256': 'changed'},
                        {'contextPolicySha256': 'changed'}, {'priorReservedSubunits': 1}, {'maximumStoryRequests': 11}]:
            with self.subTest(changes=changes), self.assertRaises(module.Failure):
                module.evaluate(module.BASE, {**plan, **changes}, lambda *args: self.fail('No transport allowed.'))

    def test_final_continuation_retains_the_explicit_revised_cap_and_pins_the_failed_report(self):
        output = module.ROOT / 'docs/progress/Sarvam-continuity'
        plan = json.loads((output / 'approved-plan.json').read_text())
        with patch.object(module, 'OUTPUT', output):
            self.assertEqual(module.validate_plan(plan), plan)
            self.assertEqual(plan['maximumNewReservedSubunits'], 6_500_000)
            self.assertEqual(plan['taskMaximumStoryRequests'], 25)
            for changes in [{'maximumNewReservedSubunits': 7_000_000}, {'previousReportSha256': 'changed'},
                            {'priorStoryRequests': 0}, {'remainingSessionReservedSubunits': 6_500_000}]:
                with self.subTest(changes=changes), self.assertRaises(module.Failure):
                    module.evaluate(module.BASE, {**plan, **changes}, lambda *args: self.fail('No transport allowed.'))

    def test_default_preflight_never_loads_a_credential_or_starts_live_processing(self):
        with patch('sys.argv', ['evaluate-sarvam-book.py']), patch.object(module, 'PLAN', module.OUTPUT / 'initial-approved-plan.json'), patch.object(module, 'prepare', return_value=({}, {})), \
             patch.object(module, 'credential', side_effect=AssertionError('No key read allowed.')) as credential, \
             patch.object(module, 'run', side_effect=AssertionError('No live run allowed.')) as run, contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(module.main(), 0); credential.assert_not_called(); run.assert_not_called()


if __name__ == '__main__': unittest.main()
