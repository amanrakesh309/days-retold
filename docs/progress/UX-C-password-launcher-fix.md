# Days Retold · Password prompt startup fix

This report records its verification/preparation snapshot. Later operational observations are in [the live-test notes](UX-C/live-testing.md); neither document grants permission to spend. [Combined source verification](commit-p7-ux.md) identifies the commit checkpoint.

27 December 2026. The reported attempt stopped before server startup: the fresh scope contained no attempt marker, operator file, app copy, grant, process file or application log. The existing ledger remained healthy at sequence 22, 9.69484 integration credits and 10 operations. The exact terminal error was requested; it was not available during this investigation.

The original launcher had a reproducible password-input failure: a password shorter than 12 characters immediately exited with `READER_LIVE_SEPARATE_PASSWORD_REQUIRED`. It also rejected spaces even though the prompt described ASCII input. The Java BCrypt helper itself passed with a fictional valid password.

The launcher now explains its requirements and prompts again for invalid input. It supports spaces in 12–64 character passphrases, retains the separate-password and printable-ASCII rules, and rejects blank, control-character, oversized and API-key-identical inputs. Correcting a password does not ask for the API key again. Hashing errors explain that no grant/server was created; closed input exits cleanly. Keys and passwords remain hidden and absent from logs. No budget, scope, provider, server, UI or reader behavior changed.

## Observed verification

| Check | Result |
| --- | --- |
| Regression against the original launcher | Reproduced the immediate exit on short input; the end-to-end password-correction test fails on the original code |
| `python3 tools/run-reader-polish-live.test.py` | **14 tests passed**, including space-passphrase preservation, re-prompting, no repeated key prompt, invalid/control input, hasher failure privacy and all previous scope guards |
| Actual Java BCrypt helper with fictional short input followed by a valid passphrase | Re-prompted, returned a valid hash, and omitted the password from output |
| `python3 /private/tmp/days-retold-password-fix-01a2b834/verify-operator.py` | Pinned packaged JAR started on separate port **18158**; health UP; actual operator login with the generated hash and space-containing fictional password succeeded; own child stopped afterwards |
| `python3 tools/run-reader-polish-live.py --check` | Prepared unused scope and retained ledger validate; no key, grant or provider request |

The packaged smoke used the same artifact SHA-256 `e8e37232dba2d44e51cb6e76af965e740dd0ed35df0dd047cba73ad4223fafef`, a temporary operator file, no provider key and no live-session argument. It stayed **restricted**, with zero paid operations, and reported `LIVE_SESSION_REQUIRED`. It did not open the retained ledger. HTTP health/login observations are not a browser/device, live-admission or paid-model verification. See [smoke evidence](UX-C/operator-password-smoke.json). Java/frontend source and the JAR were unchanged, so their previous verified builds remain the reference; this fix reruns the Python checks and actual packaged password/startup path.

Implementation used an isolated copy. Only the new reader launcher, its tests and its own live instructions were transferred after SHA-256 comparison with their starting files. Other launchers and running apps, old scopes, the current private setup and the candidate JAR were preserved. No paid call ran, no new reservation was made and no used scope was reopened. The live run still needs the owner's hidden key/password entry and operator login using the [same command](UX-C/live-testing.md).
