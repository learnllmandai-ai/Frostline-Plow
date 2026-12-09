import React, { useState } from 'react';
import {
  Bus,
  Sparkles,
  Wrench,
  UserCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';

interface OnboardingScreenProps {
  driver: DriverProfile | null;
  progressLoading?: boolean;
  onGoogleSignIn: () => Promise<void>;
  onContinueAsGuest: () => void;
  onEnterVillage: () => void;
  onSignOut: () => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  driver,
  progressLoading = false,
  onGoogleSignIn,
  onContinueAsGuest,
  onEnterVillage,
  onSignOut,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignInClick = async () => {
    setLoading(true);
    setError(null);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In could not be completed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing. Please try again or continue as guest.');
      } else if (msg.includes('popup-blocked')) {
        setError('Your browser blocked the sign-in popup. Please allow popups for this site and retry.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-900/35 p-4 pb-20 dark:bg-slate-950/55 md:p-8 md:pb-20">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-2xl rounded-2xl border border-cyan-300/80 bg-white/96 p-6 shadow-2xl dark:border-cyan-500/40 dark:bg-slate-900/95 md:p-8">
          {/* Emblem & Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
                <defs>
                  <linearGradient id="viceOnboardBg" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="55%" stopColor="#3b0764" />
                    <stop offset="100%" stopColor="#0f766e" />
                  </linearGradient>
                </defs>
                <rect
                  x="4"
                  y="4"
                  width="56"
                  height="56"
                  rx="14"
                  fill="url(#viceOnboardBg)"
                  stroke="#f472b6"
                  strokeWidth="2.5"
                />
                <circle cx="32" cy="25" r="12" fill="#f59e0b" opacity="0.92" />
                <rect x="25" y="27" width="14" height="5" rx="2" fill="#fef08a" stroke="#f59e0b" strokeWidth="1" />
                <path
                  d="M12 41 L18 33 L46 33 L52 41 L52 49 L12 49 Z"
                  fill="#fbbf24"
                  stroke="#fef3c7"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <rect x="19" y="42" width="5" height="3" fill="#0f172a" />
                <rect x="29" y="42" width="5" height="3" fill="#0f172a" />
                <rect x="39" y="42" width="5" height="3" fill="#0f172a" />
                <circle cx="16" cy="44" r="2.2" fill="#38bdf8" />
                <circle cx="48" cy="44" r="2.2" fill="#38bdf8" />
              </svg>
              <div>
                <div className="bg-gradient-to-r from-pink-500 via-amber-500 to-cyan-500 bg-clip-text text-xs font-bold tracking-widest text-transparent uppercase dark:from-pink-400 dark:via-amber-300 dark:to-cyan-300">
                  Coastal Neon Metro Bus &amp; Synthwave FM
                </div>
                <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 md:text-3xl">
                  Welcome to Vice Cab
                </h1>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-200">
              <Bus className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              <span>25-District Mega Metropolis</span>
            </div>
          </div>

          {/* 3-Step Briefing */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 dark:border-teal-500/30 dark:bg-slate-950/70">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                <UserCheck className="h-4 w-4" />
                <span>1. Board Bus Riders</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Pull your transit bus alongside glowing bus stops and press <strong>E</strong> or
                honk (<strong>H</strong>) to open the doors and cue live FM DJ shoutouts.
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-500/30 dark:bg-slate-950/70">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Wrench className="h-4 w-4" />
                <span>2. Cruise &amp; Tune FM</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Follow the 3D neon arrow across skyscraper avenues, toggle lo-fi synthwave tracks (
                <strong>R</strong>), and upgrade your bus in Otto&apos;s shop.
              </p>
            </div>

            <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-3.5 dark:border-cyan-500/30 dark:bg-slate-950/70">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
                <Sparkles className="h-4 w-4" />
                <span>3. 25 Districts &amp; Finale</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Unlock custom clearcoat liveries, Mystery Crates, and Global Top 10 boards across 25
                sprawling coastal metropolis districts.
              </p>
            </div>
          </div>

          {/* Session Security & Progress Info Box */}
          <div className="mt-5 rounded-xl border border-cyan-300/60 bg-gradient-to-r from-cyan-50 via-teal-50 to-amber-50 p-4 dark:border-cyan-500/30 dark:from-slate-950/80 dark:via-slate-900 dark:to-teal-950/35">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
              <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                <strong className="text-teal-700 dark:text-teal-300">Per-User Progress &amp; Guest Rules:</strong>{' '}
                Sign in with Google to save your separate Level 1–25 campaign progress, Vice Cash,
                and bus upgrades to your account. Guest Mode runs are session-only and restart from
                0/25 on exit or after Level 25.
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/50 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Auth Actions or Signed-in Driver Card */}
          {driver ? (
            <div className="mt-5 flex flex-col gap-4 rounded-xl border border-teal-400/50 bg-teal-50/60 p-4 dark:bg-slate-950/80 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                {driver.photoURL ? (
                  <img
                    src={driver.photoURL}
                    alt={driver.displayName}
                    className="h-12 w-12 rounded-full border-2 border-amber-400 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20 font-display text-lg font-bold text-amber-600 dark:text-amber-300">
                    {driver.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                    Google Credentials Verified
                  </div>
                  <div className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                    {driver.displayName}
                  </div>
                  {driver.email && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">{driver.email}</div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-700 hover:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  disabled={progressLoading}
                  onClick={onEnterVillage}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 font-display text-sm font-bold whitespace-nowrap shrink-0 text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-60"
                >
                  {progressLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading Progress...</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Dispatch</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleSignInClick()}
                className="inline-flex flex-1 items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 text-slate-800 shadow-lg transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
                ) : (
                  <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                )}
                <span>{loading ? 'Signing in with Google...' : 'Sign in with Google'}</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={onContinueAsGuest}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 to-cyan-400 px-5 py-3 text-sm font-bold whitespace-nowrap shrink-0 text-slate-950 shadow-lg transition-transform hover:brightness-105 disabled:opacity-60"
              >
                <span>Continue as Guest</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Instructions Bar */}
          <div className="mt-5 rounded-full border border-cyan-300/70 bg-slate-50 px-6 py-3 text-center text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300">
            <span className="font-bold text-amber-600 dark:text-amber-300">WASD / Arrows</span> drive ·{' '}
            <span className="font-bold text-emerald-600 dark:text-emerald-300">E</span> board ·{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300">H</span> horn ·{' '}
            <span className="font-bold text-pink-600 dark:text-pink-300">R</span> radio ·{' '}
            <span className="font-bold text-teal-700 dark:text-teal-300">Space</span> drift ·{' '}
            <span className="font-bold text-cyan-700 dark:text-cyan-300">Shift</span> nitro ·{' '}
            <span className="font-bold text-amber-600 dark:text-amber-300">T</span> sky ·{' '}
            <span className="font-bold text-cyan-700 dark:text-cyan-300">Esc</span> pause
          </div>
        </div>
      </div>
    </div>
  );
};
