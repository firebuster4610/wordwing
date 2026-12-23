# Wordwing

A free, browser-based communication board and English phonics practice space. Explore independently, point to a picture or type a message. Spelling is optional. No account, ads or timed drills. The microphone is optional.

[Home](https://firebuster4610.github.io/wordwing/) · [Open the board](https://firebuster4610.github.io/wordwing/app/) · [Contribute](CONTRIBUTING.md)

## Getting started

- **Spell** reads messages with an available local English voice. The bundled audio covers common words and spells unfamiliar ones. Type CAT to try one of 133 short blends. Enable Speak keys as I type and Blend words automatically in Settings.
- **Talk** listens to one short English utterance after a tap. Select the intended phrase or word, then choose Spell it for highlighted letter names and a replay. Recognition can be wrong. Wordwing never scores pronunciation. Type or use keyboard dictation if recognition is unavailable.
- **Quick words** offers everyday messages, movie comments and optional photo cards.
- **Practice** has 26 example sounds and six starter words. Q is paired with U. X appears at the end of box. Synthesized examples illustrate one pronunciation and may not match every accent.
- **Watch** includes short lessons for cat, sun and mat. Personal videos can be played locally. Other streaming apps have their own playback rules.

Follow the learner’s lead. Honor signs, gestures, refusals and their usual communication system. Avoid steering their hand or assuming a tap demonstrates understanding. This project does not assess literacy or provide therapy.

## Installation and updates

Open the board using HTTPS. In Safari on iPad or iPhone, choose Share → Add to Home Screen. In Chrome or Edge, look for Install in the menu. Launch from the new icon while connected. Wait for Settings to say “Ready offline” and test again in airplane mode before relying on offline use. Storage can be evicted. Return online to refresh it.

The app checks for updates on reopening, when reconnecting or returning to the app, and hourly while open. Close all Wordwing windows and reopen to apply a downloaded update. A fork or the separate private edition does not follow this deployment.

## Privacy

Talk requests on-device English recognition when the browser confirms availability. Otherwise an adult must opt in on the Talk panel before browser recognition can run. That service may send audio to its provider and may require a connection. Permission is kept only in this open page. Keyboard dictation has separate device privacy settings. Wordwing does not record or persist Talk audio or transcripts. Close Talk to discard the current words.

No learner account, server database, analytics or third-party runtime scripts. GitHub Pages receives web requests. Settings and optional practice logs use localStorage. Photo cards use IndexedDB. Drafts are in memory. Data is local to this browser profile and origin, not encrypted by the app. Sites on the same hostname can share an origin even across different repository paths. Use a dedicated domain for stronger isolation. Do not put private details on shared devices. Clearing browser data may erase saved items. Changing hosts or installing separately can start a fresh profile. Keep a copy of original photos and export wanted practice logs first.

## Development

Use Node 22, FFmpeg and a local HTTP server. No npm install needed.

```sh
node tools/build.mjs
node tools/audio.cjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://localhost:8080/ and /app/. Edit site/ and tools/worker.js. Regenerate site/sw.js with the build command. The worker revision covers asset bytes and worker code. GitHub Actions rebuilds this file before deploying. Only site/ is published. See [publishing](PUBLISH.md) and [notices](NOTICE.md).

## Personal pictures, local sound matching and favorite moments

1. In Settings → Photos, choose a picture you can use and assign it to a Favorite. The illustration returns if you remove the photo. The original spoken request stays the same.
2. In Settings → Board → Teach Talk a sound, pick a word and capture up to three short examples with the speaker's agreement. Pause music and speech first. In Talk, choose Match my sounds and tap the intended picture, if present. This experimental comparison uses time-aligned frequency patterns. It can suggest the wrong words. It does not evaluate speech, identify speakers or infer intent. Fewer than three choices may appear. Regular Listen continues to use separate browser speech recognition.
3. Under Watch, open a lesson or an ordinary playable file. Set start, then Set end, then Save part. Saved parts loop on selection. Choose another part from the strip or Watch → Favorite moments. File handles last only for this page session. After reopening, select the original unmodified file again. Subscription app downloads cannot be imported.
4. Favorite moments → Streaming moment stores a title, label, time and optional link. A card with no link voices a request. Regular YouTube links use a start time. YouTube Kids links must point to YouTube Kids. For other services, use their own moment links where available or seek manually. Only the service controls streaming playback, profiles and availability. Review every destination before giving the device to a child.

Sound matching needs microphone permission. Local matching processes sound in memory and saves numerical examples in localStorage, never recordings. The examples, bookmarks (including link, file name and timing information) and photo cards are private personal data accessible within this browser origin. Never submit real examples, links with private access information or family photos to the repository. Clear patterns from Teach Talk a sound and remove bookmarks through Edit. A device or browser change starts fresh. No example or bookmark is synced to other users.
