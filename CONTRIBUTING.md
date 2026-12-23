# Contribute to Wordwing

**Start with the learner.** Nonspeaking people, families, educators, clinicians and engineers are welcome. Use the [issue tracker](https://github.com/firebuster4610/wordwing/issues) for ideas or reproducible bugs. Include the browser, device, board, expected result and actual behavior. Everything in an issue is public. Use fictional text, no child photos, names, recordings or logs.

## Suggest a change

1. Fork the repository. Make a branch from main for one change.
2. Keep control placement predictable, tap targets large, focus visible and automatic sound optional. Preserve a way to stop speech. Keep personal data on the device.
3. Run the checks in README.md. Test keyboard and touch, both cases, sound interruptions, Quiet exploration, narrow screens, and offline reopening. Describe what you could not test.
4. Submit a pull request. Explain the access need, how you tested and any licensing changes. A maintainer reviews before merging. Pull requests do not deploy.

For a new word, give the intended accent, sound breakdown, example and audio source. Avoid assuming one phoneme per letter for digraphs or irregular words. Ask for review of actual playback. Supply editable source for new assets and their redistribution terms. Do not post identifiable voice recordings without permission. Contributions to original code are under Apache-2.0.

## Project map

- site/index.html, home.css and demo.js contain the introduction and audio demo.
- site/app/app.js handles spelling and blending. family.js handles practice, photos and video. speech.js handles playback.
- site/app/voice.js, phonics.js, c-sounds.js and blends.js contain bundled audio. Review generated clips separately from code changes.
- tools/worker.js implements offline playback, including byte ranges for video.
