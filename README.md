# Sué

A 28-day spiral calendar with a private journal, creative work sessions and offline listening. The year keeps its thirteen periods and special days.

<p align="center">
  <img src="docs/mobile/hoy.webp" alt="Sué spiral" width="30%" />
  <img src="docs/mobile/noche.webp" alt="Evening journal" width="30%" />
  <img src="docs/mobile/coro.webp" alt="Vibes (earlier prototype)" width="30%" />
</p>

[Mobile setup, privacy boundaries and device test plan](docs/mobile/README.md) · iOS first, shared Android app.

## Features

- **Year wheel** — scroll, drag, or flick. The page blends into the period colour. Tap a day to open it; tap the hub for today.

  <img src="docs/feature-wheel.png" alt="Year wheel" width="280" />

- **Moon sprints** — tiles, not dropdowns. Push / light / rest as a rhythm, not science.

  <img src="docs/feature-sprints.png" alt="Sprints" width="280" />

- **Frequency tuner** — a rotary dial, waveforms, optional binaural beats. Hertz is physics; assigned meanings are tradition.

  <img src="docs/feature-tuner.png" alt="Frequency tuner" width="280" />

- **Themes** — Pearl light (default), Follow system, or one of the dark skins:
  Ancient Amethyst, Ancient Wood, Solarpunk Mecha, Night Ritual, and Moss Circuit.

  <img src="docs/feature-themes.png" alt="Themes" width="280" />

- **Naming presets** — Roman I–XIII, numbers, IFC, Comte, Graves 1948, folk moons, or your 13.

  <img src="docs/feature-naming.png" alt="Naming presets" width="280" />

- **My Flame and Journal** store separate morning and evening readings, a hand-drawn mood curve, an optional photo and a note. Use the journal menu to export a password-protected copy.
- **Workshop** suggests a duration locally and lets you leave a starting point for the next session. A local GGUF model is optional.
- **Vibes** loops three original audio sketches offline after an explicit tap.

No account is required. The spiral opens immediately. The menu links to the original setup flow and calendar views.

## Quick start

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Then:

```bash
npm run test:calendar && npm run test:studio && npm run lint && npm run build
```

## How 13 × 28 works

Thirteen periods of 28 days = 364.

**Year Day** sits outside the periods. Leap years add **Leap Day** after period 6.

A synodic month is about 29.53 days — the moon is a layer on the year, not the period length. See Research for fact / calculation / interpretation labels.

## Install the app

**Web (PWA).** Both `/` and `/app` open the spiral. Install from your browser or use Add to Home Screen on iOS. The web CalDAV proxy requires a connection.

**iOS / Android (Capacitor).**

```bash
npm run cap:ios       # macOS + Xcode
npm run cap:android   # Android Studio
```

Or build the static shell and sync:

```bash
npm run cap:sync
```

The mobile export bundles local fonts, sound, and the optional inference runtime. Model weights are excluded. To add an event, choose the phone calendar from the event editor. Signing and store distribution are separate.

<details>
<summary>Optional calendar sync</summary>

**Google** (read + write)

1. Create an OAuth 2.0 Web client in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the Google Calendar API.
3. Authorized JavaScript origins: `http://localhost:3000` and your deployed origin.
4. Put the client ID in `.env.local`:

```bash
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

Without a client ID, Google stays hidden.

**Apple / iCloud** (CalDAV, web only)

1. Turn on 2FA. Create an [app-specific password](https://appleid.apple.com/).
2. In Settings, enter the Apple ID and that password.
3. The web app posts to `/api/caldav`. Credentials are **never stored on the server**.
4. This form is web-only. Remembering credentials lasts until the page reloads.

`.ics` import/export is the zero-proxy fallback.

</details>

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md). PRs need `lint`, `test:calendar`, and `build` green (GitHub Actions runs them).

## License

[MIT](./LICENSE) · © Sergio Piñeros

## Credits

Sergio Piñeros — concept and design brief.

[Michal Ferber](https://github.com/MichalAFerber/frequency-tone-generator) — MIT Web Audio oscillator pattern used by the tuner. See [THIRD_PARTY.md](./THIRD_PARTY.md).

International Fixed Calendar (Moses B. Cotsworth) is a historical 13 × 28 scheme; SÚE is a planning layer on top, not a claim of lost antiquity.
