# Wordwing for iPad

This SwiftUI app uses AVPlayer for Watch. Talk & spell opens a bundled copy of the communication board. It works independently of the web app. There is no account, telemetry service, or shared viewing history.

## Try the app

1. Download the [app playground](https://firebuster4610.github.io/wordwing/Wordwing-iPad.zip) in Safari on an iPad with iPadOS 17 or later and a compatible Swift Playground.
2. In Files, tap the ZIP to unpack it. Open Wordwing.swiftpm in Swift Playground and tap Run. To install a signed app, open the same package in Xcode on a Mac and select a signing team and device.
3. In Watch, open Set up and enable Learn from rewinds. This choice starts off. Choose a compatible movie in Files or enter a trusted, authorized HTTPS MP4, MOV, M4V or finite HLS link. Add a few related words if desired.
4. To test, play Cat. Let the video reach six seconds, tap Again and play past two seconds. Repeat from roughly six seconds twice more. Return to My videos. A new picture in Play again should open a loop. Letting that loop run does not train the app.
5. Use Set up to name a favorite, add words, hide a scene or clear all learning. Removing a video removes its scenes and its imported copy only. Keep original files elsewhere.

## Behavior

A backward move of at least two seconds counts after 1.1 seconds of playback. The first return defines a position. Returns within two seconds of that position count together. Three intentional returns create a favorite. Its end comes from the longest of the first three returns, capped at 45 seconds. Playback restarts and programmatic loop seeks never add counts. Short clips, rapid repeated taps, and slightly different destinations may produce different results. This is a rule of thumb, not evidence of what the child thinks or understands.

The card row keeps core requests in the same order. Scene words supplied during setup and words tapped repeatedly can appear alongside them. Use More words to explore. Video and language remain optional. A chosen word pauses playback for speech. No speech or spelling is required to watch.

The local catalog stores titles, file references or stream URLs, bounded scene intervals, counts and chosen words. No microphone input is used by the learner. Direct streaming hosts receive normal media requests, including seeks. Never add URLs containing private credentials. Streaming services stay in their own players. The embedded communication board uses its own separate storage. Its optional speech recognition may use a provider if enabled. Keep the same playground project between sessions. Uninstalling or replacing a project can remove local data.

## Develop

Run `python3 iPad/package.py` from the repository to assemble the offline resources and ZIP. Open `iPad/Wordwing.swiftpm` in Xcode. The checked-in code does not include signing credentials. Run `swiftc iPad/Wordwing.swiftpm/Learning.swift iPad/Tests/main.swift -o /tmp/ww-tests && /tmp/ww-tests` to exercise the learner without the UI.
