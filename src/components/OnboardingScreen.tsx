import React, { useState } from 'react';
import {
  Snowflake,
  Sparkles,
  Wrench,
  UserCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { DriverProfile } from '../game/auth';

interface OnboardingScreenProps {
  driver: DriverProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onContinueAsGuest: () => void;
  onEnterVillage: () => void;
  onSignOut: () => Promise<void>;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  driver,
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
    <div className="cozy-scrollbar fixed inset-0 z-30 overflow-y-scroll bg-slate-950/55 p-4 pb-20 md:p-8 md:pb-20">
      <div className="flex min-h-full items-center justify-center">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-700/90 bg-slate-900/95 p-6 shadow-2xl md:p-8">
        {/* Emblem & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
              <rect
                x="4"
                y="4"
                width="56"
                height="56"
                rx="14"
                fill="#1e293b"
                stroke="#f59e0b"
                strokeWidth="2.5"
              />
              <polygon points="44,14 53,28 35,28" fill="#34d399" opacity="0.85" />
              <polygon points="44,21 55,36 33,36" fill="#10b981" opacity="0.85" />
              <path
                d="M12 36 L28 28 L42 36 L38 46 L28 41 L16 46 Z"
                fill="#f59e0b"
                stroke="#fef3c7"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M12 50 Q28 45 48 50"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div>
              <div className="text-xs font-bold tracking-widest text-amber-400 uppercase">
                Driver Onboarding
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-50 md:text-3xl">
                Welcome to Frostline Plow
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 px-3 py-1.5 text-xs font-medium text-sky-200">
            <Snowflake className="h-3.5 w-3.5 text-amber-400" />
            <span>Alpine Shift Briefing</span>
          </div>
        </div>

        {/* 3-Step Cozy Briefing */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <UserCheck className="h-4 w-4" />
              <span>1. Driver Pass</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Sign in with your Google credentials for a personalized driver badge, or jump straight
              in as a guest.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Wrench className="h-4 w-4" />
              <span>2. Plow &amp; Upgrade</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Carve 3D snowdrifts, chain combo multipliers up to x8, and upgrade your blade &amp;
              boiler at the Garage.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
              <Sparkles className="h-4 w-4" />
              <span>3. Gemini Dispatch</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Tune into Alpine Radio 98.4 FM or describe custom snowy villages for Gemini to build
              in 3D.
            </p>
          </div>
        </div>

        {/* Google Credentials Guidance Box */}
        <div className="mt-5 rounded-xl border border-amber-500/35 bg-amber-950/20 p-4">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="text-xs leading-relaxed text-slate-200">
              <strong className="text-amber-300">Credentials &amp; Account Setup:</strong> Click{' '}
              <strong>Sign in with Google</strong> below to enter your Google credentials in the
              secure sign-in popup. Your game progress saves locally in your browser, and AI
              features use your Gemini API key configured in <strong>Settings &gt; Secrets</strong>.
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Auth Actions or Signed-in Driver Card */}
        {driver ? (
          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-emerald-500/40 bg-slate-950/80 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              {driver.photoURL ? (
                <img
                  src={driver.photoURL}
                  alt={driver.displayName}
                  className="h-12 w-12 rounded-full border-2 border-amber-400 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/20 font-display text-lg font-bold text-amber-300">
                  {driver.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Google Credentials Verified
                </div>
                <div className="font-display text-base font-bold text-slate-50">
                  {driver.displayName}
                </div>
                {driver.email && (
                  <div className="text-xs text-slate-400">{driver.email}</div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
              >
                Switch Account
              </button>
              <button
                type="button"
                onClick={onEnterVillage}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400"
              >
                <span>Enter Village</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
            {/* Official Google Sign-In Button Styling */}
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleSignInClick()}
              className="inline-flex flex-1 items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-lg transition-colors hover:bg-slate-100 disabled:opacity-60"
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
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400/70 hover:text-amber-200 disabled:opacity-60"
            >
              <span>Continue as Guest</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Instructions Bar */}
        <div className="mt-5 rounded-full border border-slate-800 bg-slate-950/80 px-5 py-2.5 text-center text-xs font-medium text-slate-300">
          Use <span className="text-amber-300">WASD / Arrow Keys</span> to drive ·{' '}
          <span className="text-amber-300">Space</span> to drift for boost bursts ·{' '}
          <span className="text-amber-300">Shift</span> for turbo ·{' '}
          <span className="text-amber-300">T</span> to cycle time of day ·{' '}
          <span className="text-amber-300">M</span> to mute ·{' '}
          <span className="text-amber-300">Esc</span> to pause
        </div>
        </div>
      </div>
    </div>
  );
};
