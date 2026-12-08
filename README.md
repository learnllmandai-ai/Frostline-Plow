# Frostline Plow

A cozy 3D isometric snow-plowing game set in a stylized low-poly alpine village, featuring real-time snow deformation, arcade drift and turbo physics, combo multipliers, garage rig upgrades, a dynamic day-night weather cycle, procedural lo-fi analog synth audio, Google Sign-In onboarding, and Gemini-powered village radio & custom 3D sector generation.

---

## Features

- **Real-Time 3D Snow Deformation**: High-density deformable snow grid carves clean cobblestone paths beneath your V-blade while pushing displaced snow berms along the outer edges.
- **Snappy Arcade Driving & Drift Physics**: Responsive steering with spring-damped suspension lean, `Space` drifting that charges a mini-turbo burst on release, and `Shift` turbo boosts.
- **Combo Multipliers & Priority Driveways**: Continuous plowing escalates combos from `x1` up to `x8` with ascending pentatonic synth chimes and bonus payouts for clearing cabin driveways and smashing deep drifts.
- **Staged Sectors & Garage Upgrade Stops**: Progress through four handcrafted alpine sectors (*Timberlane Loop*, *Pinecrest Commons*, *Chalet Ridge*, and *Frostpeak Summit*) and upgrade your **V-Plow Blade**, **Turbo Boiler**, **Studded Tires**, **Side Snow-Thrower**, and **Halogen Rig**—with live 3D visual changes on your truck.
- **Dynamic Day-Night & Weather Cycle**: Smoothly transitions across Dawn, Alpine Noon, Golden Dusk, and Lantern Night—brightening cabin windows, streetlamps, and truck headlights while swelling snowfall intensity.
- **Procedural Lo-Fi Analog Synth Audio**: 100% Web Audio API synth pad chord progressions, pentatonic combo chimes, and speed-reactive snow-scraping foley.
- **Gemini AI Integration (`server.ts`)**:
  - **Alpine Radio 98.4 FM**: Live weather briefings, neighbor snow-clearing requests, and Q&A with Dispatcher Clara.
  - **Storm Architect**: Describe any winter village in plain English to generate a playable 3D custom sector on the fly.
  - **Mechanic Otto**: Personalized garage upgrade recommendations for your next shift.
- **Driver Onboarding**: Sign in with Google credentials via popup OAuth or continue as a Guest Driver.

---

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Drive & Steer |
| `Space` | Drift (hold while turning; release for Drift Boost!) |
| `Shift` | Turbo Boost |
| `T` | Cycle Time of Day (Dawn / Noon / Dusk / Night) |
| `M` | Mute / Unmute Synth & Sound Effects |
| `Esc` | Pause / Resume Shift |

---

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Set `GEMINI_API_KEY` in your environment (or **Settings > Secrets** in AI Studio).

3. **Run in development** (Express API server + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```

4. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
