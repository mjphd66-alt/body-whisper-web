# Body Whisper · The last line

Open `unwind/voice/index.html` directly in a browser with JavaScript. Extract the whole folder first. Read the transcript if your browser has no local English speech voice. Play uses the first English voice reported as local by the browser. Nothing is recorded. The timer measures elapsed playback including pauses between lines. Device speed and timbre vary. Pause cancels the current line and Resume restarts that line. No MP3, speech model or provider credentials are required.

The page has a separate entry from the older soundscapes. It adds no background sound and makes no external requests or persistent writes. Static hosting can log visits independently. Opening the transcript also unlocks the optional questions for readers. Choose both a preferred length and a hypothetical one-time price response. Ordinary file and static hosting modes do not send the answer. Reload discards it.

## Local exercise

Run `python -B tools/local_review.py` with Python 3.10+ from the repository root. Open the printed loopback address in one tab. This server serves only the device preview. No installations are needed. Use synthetic answers only.

1. Start playback or open the transcript, choose two options and press Add to local test.
2. A confirmed response locks that answer. Withdraw from the same tab before reloading to undo it. A failed response is ambiguous. Retry with the same key or withdraw. No automatic retries.
3. Stop with Ctrl+C to print four synthetic counts and discard memory. No individual answers, contact information, request headers or network addresses are logged. The terminal may retain the printed totals.

Each process is its own test batch. Only matching-origin JSON with exactly a batch, an ephemeral random undo key and one of four combinations or withdrawal is accepted. In memory, the digest of that key maps to an option or withdrawal marker. Replays cannot restore a withdrawn answer. Restarting loses every answer. Reloading loses the tab’s undo key. A fresh tab may count again, so these are rehearsal operations only. This is a small single-threaded tool for a trusted local machine with a capacity of 1024 keys including withdrawals. Never expose it through a tunnel or use it for a public poll.

## Release limits

This branch is for review. The US$5 pair is a hypothetical offer. There is no checkout or public collection endpoint. Do not publish a recording without explicit rights to its voice and standalone redistribution. A production study would require separate approval and review of transport, hosting logs, retention, abuse controls and withdrawal. Keep test and live counts separate.