# Deployment handoff — prepare only

The packaged JAR serves React and the same-origin API. The default/demo profile is **mock**, requires Java 21 and has no server diary database. No deployment was performed by P8.

For local review, run:

```sh
java -jar twisted-diary.jar --spring.profiles.active=mock --server.address=127.0.0.1 --server.port=18257
```

For a later owner-authorised deployment, choose a Java 21 host and a stable HTTPS origin. Put a platform reverse proxy in front of the private app port; bind to the private container interface only when the chosen platform requires it. Keep `/api`, `/session` and UI on the same origin. Forward API statuses and JSON errors unchanged, and exclude bodies, credentials and sensitive headers from access/error logs.

Check `/api/v1/health`, capabilities, `/today`, `/diary`, `/book`, `/sample`, `/operator`, an unknown API and an unknown UI route. Confirm the actual phone can record through HTTPS and that secure HttpOnly SameSite cookies behave correctly. Do not claim these hosted checks from local HTTP or Chromium viewport emulation.

Mock/local deployments need no persistent server volume. Browser storage still belongs to its exact origin/profile and is not a server backup. Local Ollama is loopback only and cannot be a dependency for a hosted/Mac-off demo.

Future live access needs a separately approved **sarvam** scope, private key and operator hash, verified prices, the original existing H2 spending ledger and its independent anchor on persistent storage. Never provision automatically, restore an older spending total, reuse a cancelled scope or rely on a key/environment flag alone. Pro remains disabled. Choose no production host, create no cloud resources and enable no paid access as part of this handoff.
