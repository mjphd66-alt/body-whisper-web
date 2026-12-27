# The last line

At the end of the workday, picture a desk beside a window.

On the desk, a square of light touches an open notebook.

You can leave the last line just as it is.

<details>
<summary>Read part 2 of 3</summary>

Let your hands find a place to rest.

Perhaps you feel the cloth of a sleeve against your wrist.

</details>

<details>
<summary>Read part 3 of 3</summary>

In the window, the first few lights are coming on across the street.

For a moment, there is room to sit and look.

When you are ready, let your eyes settle on something nearby.

</details>

---

# Silent reading room

Open index.html in a recent browser with the repository folders together. The short exercise uses the existing public text catalog in ../voice/edition.js. The guide runs entirely on the device. No audio playback, account or server is needed. The optional support check only looks for a local English voice after you disconnect and request it.

## Preparing a standalone copy

Copy index.html, reader.css and reader.js into an empty folder with a trusted local book.js. Replace the catalog script path in the copy with book.js. Set the edition and title, then insert local print and text links at the copies marker only when those files are included. The browser treats the catalog as executable JavaScript. Use only trusted files.

Assign an array to window.readings. Each entry needs a title, intro, lines (one string per passage) and chapters (zero-based first passage and title pairs, starting at zero). Supply notes as one short reading cue per chapter. Supply score as one pair of positive integer seconds per passage, first for reading and then for a rest. The public short exercise uses a word-count estimate if score is omitted. These times are always rehearsal cues.

## Optional free sample exercise

In a separate free chapter copy only, place trial.html's contents at the optional marker. Include trial.js as a deferred script at the extra-script marker. A file opened directly keeps any selection in that tab only. The standalone complete reading needs neither trial file.

For a local synthetic rehearsal with an extracted free chapter, run the following from the repository root with Python 3.10 or later.

    python -B tools/reading_review.py "path to free chapter"

Open the printed loopback URL. The helper serves the free files by exact name. It uses a separate port, batch and response set from the voice exercise. Synthetic mode is the default. Stopping the process discards the counts. A separately authorized voluntary session would need a fresh process with --voluntary.

Only an explicit add contributes a response. The three text answers are consideration of a one-time US$3 edition, keeping the free chapter, and no interest. The denominator is their sum after withdrawals. Skips, offline selections and the separate US$5 voice concept are excluded. Repeating the same request is safe. A new tab can submit a new answer. There is no reader identification or completion tracking. Withdraw before closing the tab. No purchase is available.

Keep this helper on loopback. Do not expose it as a public service.

## Continue reading online

The [free four-minute chapter](https://body-whisper-reading.jauntydrape2048.chatgpt.site/) is for adults only. It opens on an external site for silent, text-only reading. No purchase is required. You can skip feedback if offered. To withdraw a response, you must select **Withdraw** on the original page before the posted deadline and before you refresh, leave, or close it.
