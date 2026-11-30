import { READER_SHORTCUTS } from "@/lib/reader/shortcuts";
import { ShortcutTooltip } from "@/components/learn/reader/shortcut-tooltip";

type ReaderRemoteProps = {
  onPrevious: () => void;
  onRecord: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
};

const navButtonClass =
  "flex h-11 w-11 items-center justify-center rounded-xl text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-95 disabled:pointer-events-none disabled:opacity-30";

const navIconClass = "h-5 w-5";

function ChevronLeftIcon() {
  return (
    <svg
      aria-hidden
      className={navIconClass}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      aria-hidden
      className={navIconClass}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg
      aria-hidden
      className="h-[1.35rem] w-[1.35rem]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}

export function ReaderRemote({
  onPrevious,
  onRecord,
  onNext,
  canGoPrevious,
  canGoNext,
}: ReaderRemoteProps) {
  return (
    <div className="flex justify-center" aria-label="Line navigation">
      <div className="inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-zinc-900/75 p-1.5 shadow-lg shadow-black/25 backdrop-blur-md">
        <ShortcutTooltip
          label="Previous line"
          shortcut={READER_SHORTCUTS.previousLine}
        >
          <button
            type="button"
            onClick={onPrevious}
            disabled={!canGoPrevious}
            aria-label="Previous line"
            className={`${navButtonClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900`}
          >
            <ChevronLeftIcon />
          </button>
        </ShortcutTooltip>

        <div className="mx-0.5 h-7 w-px bg-white/10" aria-hidden />

        <ShortcutTooltip label="Record" shortcut={READER_SHORTCUTS.record}>
          <button
            type="button"
            onClick={onRecord}
            aria-label="Record repetition"
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-md shadow-rose-950/35 transition hover:from-rose-400 hover:to-rose-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900"
          >
            <MicIcon />
          </button>
        </ShortcutTooltip>

        <div className="mx-0.5 h-7 w-px bg-white/10" aria-hidden />

        <ShortcutTooltip label="Next line" shortcut={READER_SHORTCUTS.nextLine}>
          <button
            type="button"
            onClick={onNext}
            disabled={!canGoNext}
            aria-label="Next line"
            className={`${navButtonClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900`}
          >
            <ChevronRightIcon />
          </button>
        </ShortcutTooltip>
      </div>
      <p className="sr-only">Previous line, record, next line</p>
    </div>
  );
}