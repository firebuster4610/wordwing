# Wordwing

A free, browser-based communication board and English phonics practice space. Explore independently, point to a picture or type a message. Spelling is optional. No account, ads, timed drills or microphone required.

[Home](https://firebuster4610.github.io/wordwing/) · [Open the board](https://firebuster4610.github.io/wordwing/app/) · [Contribute](CONTRIBUTING.md)

## Getting started

- **Spell** reads messages with an available local English voice. The bundled audio covers common words and spells unfamiliar ones. Type CAT to try one of 133 short blends. Enable Speak keys as I type and Blend words automatically in Settings.
- **Quick words** offers everyday messages, movie comments and optional photo cards.
- **Practice** has 26 example sounds and six starter words. Q is paired with U. X appears at the end of box. Synthesized examples illustrate one pronunciation and may not match every accent.
- **Watch** includes short lessons for cat, sun and mat. Personal videos can be played locally. Other streaming apps have their own playback rules.

Follow the learner’s lead. Honor signs, gestures, refusals and their usual communication system. Avoid steering their hand or assuming a tap demonstrates understanding. This project does not assess literacy or provide therapy.

## Installation and updates

Open the board using HTTPS. In Safari on iPad or iPhone, choose Share → Add to Home Screen. In Chrome or Edge, look for Install in the menu. Launch from the new icon while connected. Wait for Settings to say “Ready offline” and test again in airplane mode before relying on offline use. Storage can be evicted. Return online to refresh it.

The app checks for updates on reopening, when reconnecting or returning to the app, and hourly while open. Close all Wordwing windows and reopen to apply a downloaded update. A fork or the separate private edition does not follow this deployment.

## Privacy

No learner account, server database, analytics or third-party runtime scripts. GitHub Pages receives web requests. Settings and optional practice logs use localStorage. Photo cards use IndexedDB. Drafts are in memory. Data is local to this browser profile and origin, not encrypted by the app. Sites on the same hostname can share an origin even across different repository paths. Use a dedicated domain for stronger isolation. Do not put private details on shared devices. Clearing browser data may erase saved items. Changing hosts or installing separately can start a fresh profile. Keep a copy of original photos and export wanted practice logs first.

## Development

Use Node 22, FFmpeg and a local HTTP server. No npm install needed.

```sh
node tools/build.mjs
node tools/audio.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://localhost:8080/ and /app/. Edit site/ and tools/worker.js. Regenerate site/sw.js with the build command. The worker revision covers asset bytes and worker code. GitHub Actions rebuilds this file before deploying. Only site/ is published. See [publishing](PUBLISH.md) and [notices](NOTICE.md).
