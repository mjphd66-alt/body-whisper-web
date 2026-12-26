# Optional reading pilot

These are reusable source fragments for a single short text sample. The default handler is inert. This directory contains no chapter, filled offer, database, credentials, hosting manifest or configured release origin.

## Local integration contract

1. Prepare a single trusted HTML page with a body tag written as `<body@@BATCH@@>` and a visible `@@LABEL@@` banner. Insert question.html below the reading, replacing `@@OFFER@@` with reviewed HTML that explains exactly what the proposed text edition would include. Load question.js as a deferred script. Keep the page fully readable when the question is unavailable.
2. In a separate working copy of worker.mjs, replace the literal `/* embedded assets */ null` with a JSON object. Each key is an exact URL path, each value a pair of MIME type and text. Include the page at `/` and only its essential local resources. The handler requires same-origin external script and style files. Do not include anything private in this object.
3. Apply 0001_pilot.sql once to an empty local SQLite database outside request handling. The handler uses only the D1-style `env.DB.prepare(sql).bind(...values).first()` surface with numbered bindings. Keep schema migration separate from the standalone ES module.
4. For synthetic tests only, use a loopback HTTP adapter on 127.0.0.1 with an exact Host check, no request logging and a boolean PRACTICE binding. Use a fresh practice database. The private operator sets a single batch, with a random 32-character lower-case hex value, scope practice, an expiry in whole Unix minutes at most one hour ahead and a capacity of at most 20. The default is closed. No operator query or control belongs on a reader route.

## Counting rules

The page sends only an explicitly chosen answer and affirmative consent, with a batch and a fresh undo key. The key stays in page memory. Reloading or leaving loses it. One atomic write accepts at most one answer per key. A withdrawal overwrites that answer, even if the withdrawal races an earlier add. Used slots remain occupied until the end, so a late retry cannot recreate a withdrawn answer.

Closing intake stops new answers while allowing retries and withdrawals before expiry. Keep the original deadline. Never reopen or recycle a batch. At expiry, read final counts privately, excluding withdrawn rows, then purge the batch and its replies. Expiry alone rejects requests and does not physically erase data.

Only voluntary, non-withdrawn answers belong in the denominator. A new page can submit again. Counts do not prove distinct readers, reading completion or purchases. No analytics or public results are included. The hosting layer may still process network metadata.

Keep real and synthetic stores physically separate. A non-practice request is disabled by the empty release origin. This source is for local review only.
