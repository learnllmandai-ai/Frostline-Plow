import React from 'react';
import {
  X,
  BookOpen,
  Gamepad2,
  Snowflake,
  Sparkles,
  Wrench,
  Flame,
  UserCheck,
} from 'lucide-react';

interface InstructionsModalProps {
  onClose: () => void;
}

export const InstructionsModal: React.FC<InstructionsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 md:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-[11px] font-bold tracking-widest text-amber-400 uppercase">
                Field Manual
              </div>
              <h2 className="font-display text-xl font-bold text-slate-50">
                Frostline Plow Instructions
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-400 hover:text-white"
            aria-label="Close instructions"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="cozy-scrollbar flex-1 space-y-5 overflow-y-scroll p-6 text-sm leading-relaxed text-slate-300">
          {/* 1. What is this app? */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
              <Snowflake className="h-4 w-4" />
              <h3>What is this app?</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              <strong>Frostline Plow</strong> is a cozy 3D isometric snow-plowing game set in a
              low-poly alpine village. Every road and cabin driveway is covered in real-time
              deformable 3D snow—as you drive, your steel V-blade carves clean cobblestone paths,
              pushes puffy snowbanks along the sides, and triggers dynamic snow spray while a
              day-night weather cycle shifts lighting from crisp alpine dawn to lantern-lit snowy
              nights.
            </p>
          </section>

          {/* 2. How should we play? */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-emerald-300">
              <Gamepad2 className="h-4 w-4" />
              <h3>How should we play?</h3>
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300">
              <li>
                <strong>Clear Village Roads:</strong> Drive over snow-covered streets and priority
                cabin driveways until you reach the sector&apos;s target percentage (shown in the
                top-left progress bar).
              </li>
              <li>
                <strong>Chain Combo Multipliers:</strong> Keep plowing snow continuously without
                pausing too long to grow your combo multiplier from <strong>x1</strong> up to{' '}
                <strong>x8</strong> for bonus Snow Bucks and ascending synth chimes.
              </li>
              <li>
                <strong>Drift for Boost Bursts:</strong> Hold <strong>Space</strong> while turning
                to kick out a smooth snow drift. Hold the drift briefly and release to fire a free{' '}
                <strong>Drift Boost</strong> and refill your Turbo meter.
              </li>
              <li>
                <strong>Smash Deep Drifts &amp; Driveways:</strong> Burst through tall snowdrifts
                for tactile impacts and finish glowing cabin driveways for hefty cash bonuses.
              </li>
            </ol>
          </section>

          {/* 3. Controls & Shortcuts */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-sky-300">
              <Flame className="h-4 w-4" />
              <h3>Controls &amp; Shortcuts</h3>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ['WASD / Arrow Keys', 'Drive, reverse & steer'],
                ['Space', 'Drift (release for boost burst)'],
                ['Shift', 'Burn Turbo tank for high speed'],
                ['T', 'Cycle Dawn / Noon / Dusk / Night'],
                ['M', 'Mute / Unmute lo-fi synth & SFX'],
                ['Esc', 'Pause or resume active shift'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs"
                >
                  <span className="font-mono-num font-bold text-amber-300">{key}</span>
                  <span className="text-right text-slate-300">{desc}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Garage Upgrades & Gemini Features */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-amber-300">
              <Wrench className="h-4 w-4" />
              <h3>Garage Upgrades &amp; Progression</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Between neighborhood sectors, visit the <strong>Garage Upgrade Stop</strong> to spend
              your Snow Bucks on five upgrades—<strong>V-Plow Blade</strong>,{' '}
              <strong>Turbo Boiler</strong>, <strong>Studded Tires</strong>,{' '}
              <strong>Side Snow-Thrower</strong>, and <strong>Halogen Rig</strong>. Upgrades
              visibly transform your 3D truck and carry across sectors, saved automatically in your
              browser.
            </p>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center gap-2 font-display text-base font-bold text-sky-300">
              <Sparkles className="h-4 w-4" />
              <h3>Gemini AI Features &amp; Driver Pass</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
              <li>
                <strong>Alpine Radio 98.4 FM:</strong> Tune in for live weather briefings and
                neighbor requests from Dispatcher Clara, or radio in your own questions.
              </li>
              <li>
                <strong>Storm Architect:</strong> Describe any snowy town layout or storm mood and
                Gemini generates a playable 3D village sector in real time.
              </li>
              <li>
                <strong>Mechanic Otto:</strong> Ask Otto in the Garage for tailored upgrade advice
                before your next shift.
              </li>
              <li className="flex items-start gap-1.5 pt-1 text-slate-400">
                <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Use <strong>Sign in with Google</strong> on the Onboarding screen for a
                  personalized driver badge, or play anytime as a Guest.
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-2 font-display text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
