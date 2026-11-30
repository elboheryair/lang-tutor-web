type EyeBreakNoticeProps = {
  minutes: number;
  onDismiss: () => void;
  isDark: boolean;
};

export function EyeBreakNotice({
  minutes,
  onDismiss,
  isDark,
}: EyeBreakNoticeProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4"
      role="alertdialog"
      aria-labelledby="eye-break-title"
      aria-describedby="eye-break-desc"
    >
      <div
        className={`pointer-events-auto max-w-sm rounded-2xl border p-5 shadow-xl ${
          isDark
            ? "border-white/15 bg-zinc-900/95"
            : "border-zinc-200 bg-white"
        }`}
      >
        <p
          id="eye-break-title"
          className={`text-sm font-medium ${
            isDark ? "text-zinc-100" : "text-zinc-900"
          }`}
        >
          Time for an eye break
        </p>
        <p
          id="eye-break-desc"
          className={`mt-1 text-sm ${
            isDark ? "text-zinc-400" : "text-zinc-600"
          }`}
        >
          You have been reading actively for about {minutes} minutes. Look away
          from the screen, blink, and stretch before you continue.
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Thanks, I&apos;ll take a break
        </button>
      </div>
    </div>
  );
}