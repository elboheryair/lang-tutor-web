type SourceImportActivityProps = {
  active: boolean;
  label: string;
  onCancel: () => void;
};

function Spinner() {
  return (
    <svg
      aria-hidden
      className="h-5 w-5 animate-spin text-indigo-300"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 14.93-4"
      />
    </svg>
  );
}

export function SourceImportActivity({
  active,
  label,
  onCancel,
}: SourceImportActivityProps) {
  if (!active) return null;

  return (
  <div
    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <div className="flex min-w-0 items-center gap-2.5">
      <Spinner />
      <p className="text-sm font-medium text-indigo-100">{label}</p>
    </div>
    <button
      type="button"
      onClick={onCancel}
      className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
    >
      Cancel
    </button>
  </div>
  );
}