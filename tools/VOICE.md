# Body Whisper · Listening room

Open `unwind/voice/index.html` in a browser after extracting the folder. The repository includes the eight-line preview with text and optional local English device speech. It contains no new recordings or long manuscripts. Device playback uses the first English voice marked local by the browser. Duration varies and Resume repeats the current passage. If no local voice is available, use Text only.

## What gets counted

The page keeps a single current run in memory. It sends no playback events. Ordinary file and static modes keep the optional choice in that tab. Reloading clears it. External hosts can log visits independently.

* Fixed audio needs a natural end, a single played range covering the recording, enough playing time at normal speed and no seeking. A seek, speed change or mute during play disqualifies completion. Pauses are allowed. Use Stop then Play for a fresh run.
* Local speech must start and end each passage in order. Moving to a different passage disqualifies completion. Text has no playback.
* Switching stories or modes resets the current sample. A saved choice retains the original sample, even across retries. Finished playback cannot establish attention, identity or willingness to pay.
* The preferred length and hypothetical one-time US$5 response are independent of which story was tried. The denominator in each displayed row is confirmed, unwithdrawn choices for that story, mode, playback state and length preference. Declines and people who never responded are unknown. Multiple tabs can represent one person. These counts are neither sales nor a conversion rate.

## Local rehearsal

Run `python -B tools/local_review.py --practice` from the repository root with Python 3.10+. Open the printed loopback address. Use only fictional answers in this practice process. Each process starts empty. A separately approved voluntary local session uses a separate process without the practice flag.

1. Try the page or skip playback. No thanks sends nothing. Only Add to local count posts an answer.
2. Open Local totals and request a snapshot. No automatic polling is used. Withdraw in the same tab before closing or reloading. On a missing response, retry with the same key or withdraw.
3. Stop with Ctrl+C to discard all counts. No answer files, cookies, request metadata or access logs are written by the application.

The server accepts same-origin JSON with exactly the current process batch, a random per-answer undo key and an enumerated operation. It stores only a key digest and an option or withdrawal marker in volatile memory. A withdrawn key cannot be reactivated. The limit is 1,024 keys including markers. A restart loses every answer. The client classifies playback, so a submitted category is not independent evidence. Use a trusted local machine. Do not expose the server to a network or tunnel. It has no public collection or checkout service.

## Preparing a separate recording edition

Use a private copy. Keep the original catalog and all unreleased material out of public commits. In `edition.js`, set the story ID to `desk`, `quilt` or `window`. Supply title, intro, an array of passage strings and chapters as pairs of zero-based passage index and label. Use a local, rights-cleared MP3 filename with letters, digits, underscores or hyphens. Set `file`, measured `duration` in seconds, `starts` in seconds from zero in strictly increasing order, and a clear `disclosure` including voice origin, scope and actual duration. The optional `parts` array supplies navigation points for an excerpt. The browser rejects timing mismatches greater than a quarter second. Check final timing, rights and release approval separately. Never include local review tools or response data in a buyer package.