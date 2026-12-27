import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('usage_forecast', Path(__file__).with_name('estimate-usage.py'))
usage = importlib.util.module_from_spec(spec)
spec.loader.exec_module(usage)


class UsageForecastTest(unittest.TestCase):
    def test_measured_translation_cannot_fit_one_but_fits_three(self):
        result = usage.forecast('translation', characters=698, cap=1)
        self.assertEqual('1.396000', result['publicINRExGSTUpperRoundedToSubunit'])
        self.assertEqual(2792000, result['reservationSubunits'])
        self.assertFalse(result['fitsConservativeCap'])
        self.assertTrue(usage.forecast('translation', characters=698, cap=3)['fitsConservativeCap'])

    def test_translation_boundary_includes_every_unit(self):
        self.assertTrue(usage.forecast('translation', characters=750, cap=3)['fitsConservativeCap'])
        self.assertFalse(usage.forecast('translation', characters=751, cap=3)['fitsConservativeCap'])

    def test_partial_audio_second_rounds_up_before_pricing(self):
        result = usage.forecast('transcription', seconds='0.01', cap=1)
        self.assertEqual(1, result['units']['billedWholeSeconds'])
        self.assertEqual(16334, result['reservationSubunits'])
        self.assertEqual(490000, usage.forecast('transcription', seconds='30')['reservationSubunits'])

    def test_story_counts_full_prompt_and_all_billed_output(self):
        result = usage.forecast('story', input_tokens=5227, output_tokens=768, cap=1)
        self.assertEqual(142940, result['reservationSubunits'])
        self.assertFalse(result['actualProviderChargeObserved'])
        self.assertEqual(0, result['providerRequests'])

    def test_unverified_service_and_invalid_counts_fail_closed(self):
        for call in (lambda: usage.forecast('narration'), lambda: usage.forecast('translation', characters=0),
                     lambda: usage.forecast('story', input_tokens=0), lambda: usage.forecast('transcription', seconds='-1')):
            with self.assertRaises(ValueError):
                call()


if __name__ == '__main__':
    unittest.main()
