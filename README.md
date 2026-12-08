# BEAT → SHADER

Audio in. Light out. A live visuals instrument that runs in the browser: it listens to a track or your mic, finds the beat, and drives WebGL shaders and kinetic typography. Describe a look in plain English and tell it when to switch ("on the chorus drop").

**Live:** https://beat-to-shader.pages.dev

![Chrome look](docs/1-look-chrome.png)
![Scope look with CRT](docs/2-look-scope-crt.png)
![New looks and camera layer](docs/3-new-looks.png)
![Mosaic look, one of nineteen](docs/4-look-mosaic.png)
![Comet look](docs/5-look-comet.png)

Built for the Creators AI Winter Challenge.

## What it does

- **Sources:** built-in synthesized demo track, live microphone, or any audio file (drag and drop).
- **Analysis (Web Audio API, in the browser):** bass / mid / high bands, spectral-flux onset detection, BPM estimate, build and drop detection, a simple energy and brightness based mood readout. No audio leaves the page.
- **Nineteen GLSL looks:** Aurora, Scope (real waveform and spectrum ring), Grid (synthwave), Chrome (liquid metal), Tunnel (prism kaleidoscope), Frost (ice and snow), Sonar (radial spectrum with ping rings), Storm (warp streaks that stretch on builds), Bloom (metaballs per band), Laser (beam fan), Terrain (wireframe ridges), Void (black-hole accretion disk), Silk (flowing waveform ribbons), Nebula (deep-space clouds and stars), Dots (dot-matrix equalizer wall), Ember (rising fire sparks), Vinyl (spinning record grooves with a spectrum ring), Mosaic (stained-glass tiles that glow with the spectrum), Comet (meteor streaks over a starfield). Glitch wipe between looks, CRT / scanline / grain post effects.
- **Kinetic type:** slam, stack, wave, marquee, glitch-decode. Words react to every beat with RGB split.
- **Natural-language control:** type "switch to a grainy 1980s CRT oscilloscope on the chorus drop". A Gemini call (free tier, server side in a Cloudflare Pages Function) turns it into a look config and a trigger. A local keyword parser runs if the model is unavailable. Triggers: now, on the drop, on the build, every N bars or beats, at bar N.
- **Output:** record canvas plus audio to WebM, with an alpha (transparent) mode, a shareable look link, and an OBS browser source URL (`?obs=1`).

- **Watch the show:** one tap on the intro screen starts a directed set on the demo track with the interface hidden: a calm open, a build, a hard cut on the drop (one look, one burst of particles, a few slammed words), then a quiet release. Looks rotate every drop. Press `H` for the controls.
- **Lyric sequencer:** type lines separated by `/`, pick LYRIC, and one line plays per bar with a word revealed on each beat.
- **Particles and fold:** beat-driven particle bursts (a big one on every drop), a kaleidoscope fold, and a zoom punch on each beat.
- **Help overlay:** press `?` for every key and tip.
- **Auto-VJ:** the engine switches look, type mode, hue and CRT on every drop and rotates looks every 8 bars.
- **Camera layer:** webcam edge detection tinted by the current look and kicked by the beat. Frames stay in the browser.
- **Scenes:** four slots with built-in presets; save your own (stored in localStorage). Export a whole set as a scene pack file (looks, knobs, modes) and import one back to share a rig between machines.
- **Timeline:** rolling energy graph with drop and build markers.
- **Perform:** pads and keys A S D F (pulse, glitch, word slam, colour jump), plus Web MIDI (notes 36-44 select looks, other notes hit, CC 1-5 drive the knobs).
- **Safe mode:** removes flashes and softens glitch and drop effects for photosensitive viewers.

## Run it

It is a static site plus one optional function.

```
npx serve .          # or any static server
```

Natural-language control calls `/api/look`. To enable the model on Cloudflare Pages, add a secret `GEMINI_API_KEY` (optionally `GEMINI_MODEL`, default `gemini-3.1-flash-lite`). Without it, the local parser handles commands.

Keys: `1-9 0 - =` looks, `Q W E R T U Y` type modes, `P` particles, `K` fold, `?` help, `A S D F` hits, `V` Auto-VJ, `B` camera, `N` safe mode, `[ ]` scenes, `C` CRT, `H` hide HUD, `F` fullscreen, `Space` pause, `/` command bar.

## Files

| File | Role |
| --- | --- |
| `audio.js` | Audio engine: demo synth, mic, file, analysis (bands, onsets, BPM, drop, mood) |
| `shaders.js` | GLSL looks and shared post pipeline |
| `kinetic.js` | Kinetic typography on a 2D canvas |
| `nl.js` | Command parser and Gemini client |
| `app.js` | WebGL loop, HUD, cues, recording, sharing |
| `extra.js` | Camera layer, Auto-VJ, scenes, timeline, hits, MIDI, safe mode |
| `functions/api/look.js` | Cloudflare Pages Function calling Gemini |

## Limits

- Band split, not ML stem separation.
- "Mood" is a heuristic from energy, brightness and tempo.
- OBS browser source needs OBS to allow microphone access.

## AI disclosure

Built with AI assistance (Instinct, an AI assistant working for the author, wrote the code from the author's idea and direction). Natural-language control uses Google Gemini at runtime. The demo track is generated in the browser with Web Audio oscillators and noise. Fonts: Syncopate and JetBrains Mono (Google Fonts, OFL).
