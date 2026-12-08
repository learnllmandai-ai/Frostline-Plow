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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 dark:bg-slate-950/70 md:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-cyan-300/80 bg-white shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-amber-500 dark:text-amber-400" />
            <div>
              <div className="text-[11px] font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
                Field Manual
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Frostline Plow Instructions
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 text-slate-600 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
            aria-label="Close instructions"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="cozy-scrollbar flex-1 space-y-4 overflow-y-scroll p-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-amber-600 dark:text-amber-300">
              <Snowflake className="h-4 w-4" />
              <h3>25-Level Alpine Campaign</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              <strong>Frostline Plow</strong> challenges you across <strong>25 escalating levels</strong>{' '}
              beneath shifting dawn, noon, dusk, and Northern Lights skies. Each level has its own{' '}
              <strong>shift countdown timer</strong> (scaling from 2:30 up to 4:30)—reach the
              snow-clearing goal percentage before time expires to unlock the next level and claim a{' '}
              <strong>Mystery Crate</strong> packed with Snow Bucks, free mechanic upgrades, or
              metallic truck paint liveries. Complete Level 25 to unlock the creator feedback form!
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-teal-700 dark:text-teal-300">
              <Gamepad2 className="h-4 w-4" />
              <h3>How to Play</h3>
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
              <li>
                <strong>Clear Village Roads:</strong> Drive over snow-covered streets and priority
                cabin driveways until you hit the top-left goal percentage.
              </li>
              <li>
                <strong>Chain Combo Multipliers:</strong> Plow snow continuously without long pauses
                to grow your multiplier up to <strong>x8</strong> for extra Snow Bucks.
              </li>
              <li>
                <strong>Drift for Boost Bursts:</strong> Hold <strong>Space</strong> while turning,
                then release to fire a free <strong>Drift Boost</strong> and refill Turbo.
              </li>
              <li>
                <strong>Watch for Black Ice:</strong> Starting in Level 5, cleared ice patches reduce
                cornering grip—upgrade your Studded Tires in the Garage!
              </li>
            </ol>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-cyan-700 dark:text-cyan-300">
              <Flame className="h-4 w-4" />
              <h3>Controls &amp; Shortcuts</h3>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ['WASD / Arrow Keys', 'Drive, reverse & steer'],
                ['Space', 'Drift (release for boost burst)'],
                ['Shift', 'Burn Turbo tank for high speed'],
                ['C / V', 'Switch 5 views (5:00 limit each per level)'],
                ['T', 'Cycle Dawn / Noon / Dusk / Night'],
                ['M', 'Mute / Unmute lo-fi synth & SFX'],
                ['Esc', 'Pause or resume active shift'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="font-mono-num font-bold text-amber-600 dark:text-amber-300">
                    {key}
                  </span>
                  <span className="text-right">{desc}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-amber-600 dark:text-amber-300">
              <Wrench className="h-4 w-4" />
              <h3>Expanded Garage &amp; 3D Rig Bay</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              Visit the <strong>Alpine Garage Workshop</strong> anytime (even while paused!) to
              upgrade your <strong>V-Plow Blade</strong>, <strong>Turbo Boiler</strong>,{' '}
              <strong>Studded Tires</strong>, <strong>Side Snow-Thrower</strong>, and{' '}
              <strong>Halogen Rig</strong>, buy early <strong>Metallic Paints</strong>, equip custom{' '}
              <strong>Blade Styles</strong>, <strong>Roof &amp; Salt Gear</strong>, and{' '}
              <strong>Underglow LEDs</strong>, pick a drivetrain tune, test your horn &amp; beams,
              or ask <strong>Mechanic Otto</strong> for upgrade recommendations.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-cyan-700 dark:text-cyan-300">
              <Sparkles className="h-4 w-4" />
              <h3>Custom 3D Sectors &amp; Auto-Sign-Out</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
              <li>
                <strong>Custom 3D Sector Builder:</strong> Scroll down on the Title Screen to craft
                custom alpine layouts, sky lighting, snowfall intensity, and black-ice hazards ready
                to plow immediately.
              </li>
              <li className="flex items-start gap-1.5 pt-1 text-slate-600 dark:text-slate-400">
                <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>
                  Sign in with Google on launch or drive as a Guest; your session always launches
                  signed out and signs out automatically on close.
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-5 py-2 font-display text-sm font-bold text-slate-950 shadow hover:brightness-105"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
