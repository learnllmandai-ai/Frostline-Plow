import React from 'react';
import {
  X,
  BookOpen,
  Gamepad2,
  Bus,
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
                Metro Bus Manual
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Vice Cab Bus Instructions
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
              <Bus className="h-4 w-4" />
              <h3>25-District Mega Metropolis Career</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              <strong>Vice Cab</strong> puts you at the wheel of a full-size{' '}
              <strong>Coastal Metro Transit Bus</strong> across{' '}
              <strong>25 sprawling neon districts</strong> filled with skyscrapers, palm-lined
              boulevards, and Art Deco landmarks. Every district gives you a{' '}
              <strong>5-minute (5:00) shift timer</strong>—complete all group fares before time
              expires to unlock the next district and claim a <strong>Mystery Crate</strong> packed
              with Vice Cash, free upgrades, or clearcoat bus liveries!
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-teal-700 dark:text-teal-300">
              <Gamepad2 className="h-4 w-4" />
              <h3>How to Play</h3>
            </div>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed">
              <li>
                <strong>Board Passenger Groups &amp; Live FM DJ:</strong> Spot green curbside bus
                stop shelters on the boulevard or rotating radar. Pull alongside and press{' '}
                <strong>E</strong> (or honk with <strong>H</strong>) to board the waiting group—your
                live <strong>Vice Wave FM DJ</strong> announces every boarding group over the radio!
              </li>
              <li>
                <strong>Synthwave Bus Dashboard Radio:</strong> Toggle your lo-fi synthwave radio{' '}
                <strong>FM ON/OFF</strong> or switch between 4 stations anytime from the bus
                dashboard or by pressing <strong>R</strong>.
              </li>
              <li>
                <strong>Follow the Neon GPS Beacon:</strong> Follow the 3D GPS arrow and pink radar
                dot across city avenues to their drop-off bay, then slow down to let them disembark.
              </li>
              <li>
                <strong>Keep VIP Coach Comfort High:</strong> Avoid slamming skyscrapers, palm
                trunks, or hotel walls to preserve your 100% VIP Rating and full tip payout. Hold{' '}
                <strong>Space</strong> while turning to drift, then release for a{' '}
                <strong>Drift Turbo</strong>!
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
                ['WASD / Arrow Keys', 'Drive, brake & steer bus'],
                ['E / F', 'Board passenger group at bus stop'],
                ['H', 'Sound bus air horn (& board group at stop)'],
                ['R', 'Switch lo-fi synthwave radio track'],
                ['Space', 'Coach drift (release for boost)'],
                ['Shift', 'Burn Nitro tank for highway speed'],
                ['C / V', 'Switch 5 camera views freely anytime'],
                ['T / M / Esc', 'Cycle sky / Mute audio / Pause shift'],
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
              <h3>Vice Cab Bus Depot &amp; Custom Shop</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed">
              Visit the <strong>Bus Depot</strong> anytime (even while paused!) to upgrade your{' '}
              <strong>Curb Boarding Sensor</strong>, <strong>Twin Turbo Diesel</strong>,{' '}
              <strong>Heavy Duty Radials</strong>, <strong>Coach Farebox Meter</strong>, and{' '}
              <strong>HID Roof &amp; Headlamps</strong>, buy <strong>Metallic Liveries</strong>,
              equip <strong>Front Bumpers &amp; Cowcatchers</strong>, <strong>Roof Pods</strong>,
              and <strong>Underbody Neon LEDs</strong>, or ask <strong>Mechanic Otto</strong> for
              tuning advice.
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/75">
            <div className="flex items-center gap-2 font-display text-base font-bold text-cyan-700 dark:text-cyan-300">
              <Sparkles className="h-4 w-4" />
              <h3>Custom 3D Districts &amp; Account Rules</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
              <li>
                <strong>Custom 3D District Builder:</strong> Scroll down on the Title Screen to craft
                custom mega-city street networks, sky lighting, rain intensity, and fare counts.
              </li>
              <li className="flex items-start gap-1.5 pt-1 text-slate-600 dark:text-slate-400">
                <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                <span>
                  Sign in with Google to persist Level 1–25 progress per user, or drive in Guest
                  Mode (resets 0–25 on exit and after Level 25).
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
