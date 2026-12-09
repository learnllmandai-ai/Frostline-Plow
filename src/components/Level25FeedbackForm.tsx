import React, { useState } from 'react';
import { CheckCircle2, Loader2, Send, Star, AlertCircle, Sparkles } from 'lucide-react';
import { DriverProfile } from '../game/auth';
import { DifficultyFeel, submitLevel25Feedback } from '../game/feedback';

interface Level25FeedbackFormProps {
  driver: DriverProfile | null;
}

const FAVORITE_OPTIONS = [
  '25-District Campaign',
  'Coastal Neon Visuals',
  'Taxi Dispatch & Driving',
  'Mystery Crates',
  'Garage & Paints',
  'Custom Districts',
];

const DIFFICULTY_OPTIONS: DifficultyFeel[] = [
  'Too Easy',
  'Balanced',
  'Challenging',
  'Intense',
];

export const Level25FeedbackForm: React.FC<Level25FeedbackFormProps> = ({ driver }) => {
  const [rating, setRating] = useState<number>(5);
  const [favoritePart, setFavoritePart] = useState<string>('25-District Campaign');
  const [difficultyFeel, setDifficultyFeel] = useState<DifficultyFeel>('Balanced');
  const [driverName, setDriverName] = useState<string>(
    driver?.displayName ?? 'Guest Vice Cab Driver',
  );
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write a short note about your 25-level journey before submitting.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const id = await submitLevel25Feedback({
        rating,
        favoritePart,
        difficultyFeel,
        message,
        driverName,
      });
      setSubmittedId(id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send feedback right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="mt-5 rounded-2xl border border-teal-400/50 bg-teal-50 p-5 text-center dark:border-teal-400/40 dark:bg-teal-950/40">
        <CheckCircle2 className="mx-auto h-9 w-9 text-teal-600 dark:text-teal-300" />
        <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-slate-50">
          Feedback Sent to Vice Cab HQ!
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Thank you for completing all 25 coastal districts and sharing your review. Your response
          is saved securely for the creator to read.
        </p>
        <div className="mt-2 font-mono-num text-[11px] text-teal-700 dark:text-teal-300">
          Ref: {submittedId}
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mt-5 rounded-2xl border border-cyan-300/70 bg-gradient-to-br from-cyan-50 via-white to-amber-50 p-4 text-left shadow-lg dark:border-cyan-500/40 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/40"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-400" />
        <div>
          <div className="text-[10px] font-bold tracking-widest text-teal-700 uppercase dark:text-teal-300">
            Level 25 Grand Finale
          </div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            Send Your Player Feedback
          </h3>
        </div>
      </div>

      {/* Star Rating */}
      <div className="mt-3">
        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Overall Experience Rating
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`Rate ${n} stars`}
              className="rounded-lg p-1 transition-transform hover:scale-110"
            >
              <Star
                className={`h-6 w-6 ${
                  n <= rating
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            </button>
          ))}
          <span className="ml-2 font-mono-num text-xs font-bold text-amber-600 dark:text-amber-300">
            {rating}/5
          </span>
        </div>
      </div>

      {/* Favorite Part */}
      <div className="mt-3">
        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Favorite Part
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {FAVORITE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFavoritePart(opt)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                favoritePart === opt
                  ? 'bg-gradient-to-r from-teal-500 to-sky-500 text-slate-950 shadow-sm'
                  : 'border border-slate-300 bg-white text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Difficulty Feel */}
      <div className="mt-3">
        <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          25-Level Difficulty Curve
        </div>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5">
          {DIFFICULTY_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDifficultyFeel(opt)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                difficultyFeel === opt
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'border border-slate-300 bg-white text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Driver Name */}
      <div className="mt-3">
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Driver Name
          <input
            type="text"
            maxLength={60}
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      {/* Message */}
      <div className="mt-3">
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Message for the Creator
          <textarea
            rows={3}
            maxLength={800}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share what you loved, what felt tough, or ideas for future Vice Cab districts..."
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </label>
      </div>

      {error && (
        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-400/50 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-400 via-cyan-400 to-amber-400 px-4 py-2.5 font-display text-sm font-bold text-slate-950 shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        <span>{submitting ? 'Sending Feedback...' : 'Submit Level 25 Feedback'}</span>
      </button>
    </form>
  );
};
