#!/usr/bin/env python3
"""Offline P7 PAYG forecast from counts only. Never reads text, keys, environment, ledger or network."""
import argparse
from fractions import Fraction
import json

MICRO = 1_000_000


def ceil(value):
    return (value.numerator + value.denominator - 1) // value.denominator


def credits(subunits):
    return f'{subunits // MICRO}.{subunits % MICRO:06d}'


def forecast(service, *, characters=None, seconds=None, input_tokens=None, output_tokens=768, cap=None):
    if service == 'translation':
        if characters is None or characters <= 0:
            raise ValueError('Supply positive conservative character units, not text.')
        cost = Fraction(characters * 2, 1000)
        units = {'conservativeCharacterUnits': characters}
    elif service == 'transcription':
        if seconds is None or Fraction(str(seconds)) <= 0:
            raise ValueError('Supply positive recording seconds.')
        billed = ceil(Fraction(str(seconds)))
        cost = Fraction(billed * 49, 6000)
        units = {'billedWholeSeconds': billed}
    elif service == 'story':
        if input_tokens is None or input_tokens <= 0 or output_tokens <= 0:
            raise ValueError('Supply bounds for the complete prompt and billed output, including reasoning.')
        cost = Fraction(input_tokens * 10 + output_tokens * 25, MICRO)
        units = {'fullPromptInputTokenBound': input_tokens, 'outputTokenBoundIncludingReasoning': output_tokens}
    else:
        raise ValueError('No verified forecast is configured for this service.')
    reserved = ceil(cost * 2 * MICRO)
    result = {'status': 'OFFLINE_FORECAST_NOT_SPENDING_APPROVAL', 'service': service, 'units': units,
              'publicINRExGSTUpperRoundedToSubunit': credits(ceil(cost * MICRO)),
              'applicationReservationCredits': credits(reserved), 'reservationSubunits': reserved,
              'reservationBasis': 'Twice reviewed public PAYG ex-GST rates; owner-confirmed INR 1 per credit.',
              'actualProviderChargeObserved': False, 'providerRequests': 0,
              'priceSource': 'https://docs.sarvam.ai/api/getting-started/pricing',
              'priceLimit': 'Reverify before a future session; story pricing is introductory through the end of 2026.'}
    if cap is not None:
        requested = Fraction(str(cap))
        if requested <= 0:
            raise ValueError('The proposed cap must be positive.')
        result['proposedCapCredits'] = str(cap)
        result['fitsConservativeCap'] = reserved <= requested * MICRO
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('service', choices=['story', 'translation', 'transcription'])
    parser.add_argument('--characters', type=int, help='Conservative UTF-16 units counted from the exact saved input, including spaces.')
    parser.add_argument('--seconds', help='Verified recording duration; rounded up to whole seconds.')
    parser.add_argument('--input-token-bound', type=int, help='Bound for the whole serialized prompt, schema and model overhead.')
    parser.add_argument('--output-token-bound', type=int, default=768)
    parser.add_argument('--cap', help='Proposed integration-credit cap; this never grants permission.')
    args = parser.parse_args()
    try:
        result = forecast(args.service, characters=args.characters, seconds=args.seconds,
                          input_tokens=args.input_token_bound, output_tokens=args.output_token_bound, cap=args.cap)
    except (ValueError, ZeroDivisionError):
        parser.error('Invalid counts or cap. No key, ledger or provider was accessed.')
    print(json.dumps(result, indent=2))


if __name__ == '__main__':
    main()
