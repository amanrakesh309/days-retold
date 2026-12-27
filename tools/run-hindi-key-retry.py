#!/usr/bin/env python3
"""One approved Hindi retry with a freshly entered key; retain the existing 5.72694-credit total."""
import importlib.util
from pathlib import Path

spec=importlib.util.spec_from_file_location('days_retold_rekey_retry',Path(__file__).with_name('run-translation-retry.py'))
retry=importlib.util.module_from_spec(spec)
spec.loader.exec_module(retry)
retry.PRIVATE=retry.ROOT/'runtime/p7-hindi-key-retry'
retry.BASELINE_RESERVED_SUBUNITS=5_726_940
retry.BASELINE_OPERATION_COUNT=3
retry.BASELINE_SEQUENCE=7

if __name__=='__main__':
    retry.main()
