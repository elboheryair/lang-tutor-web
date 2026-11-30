"use client";

import { importDocumentFromFile } from "@/app/(authenticated)/learn/source/actions";
import { SourceImportActivity } from "@/components/learn/source-import-activity";
import { useCancellableImport } from "@/components/learn/use-cancellable-import";
import { UPLOAD_ACCEPT } from "@/lib/documents/parse-file";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

function FileGlyph() {
  return (
    <svg
      aria-hidden
      className="h-8 w-8 text-indigo-300/90"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

export function FileUploadZone() {
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const { error, isPending, runImport, cancelImport, setError } =
    useCancellableImport();

  const clearSelection = useCallback(() => {
    setSelectedName(null);
    setError(null);
    setDragActive(false);
    formRef.current?.reset();
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, [setError]);

  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) clearSelection();
    }
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [clearSelection]);

  function openFilePicker() {
    if (isPending) return;
    inputRef.current?.click();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const file = inputRef.current?.files?.[0];
    if (!file || file.size === 0) {
      setError("Choose a file to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    runImport(() => importDocumentFromFile({}, formData), {
      onReset: clearSelection,
    });
  }

  const dropZoneClass = (() => {
    if (isPending) {
      return "source-import-surface-active border-indigo-400/50 bg-indigo-500/15";
    }
    if (selectedName) {
      return "border-indigo-400/55 bg-indigo-500/12 ring-2 ring-indigo-400/20";
    }
    if (dragActive) {
      return "border-indigo-400 bg-indigo-500/10";
    }
    return "border-white/20 bg-zinc-900/50 hover:border-indigo-400/60";
  })();

  return (
    <form
      ref={formRef}
      encType="multipart/form-data"
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <input
        ref={inputRef}
        type="file"
        name="file"
        accept={UPLOAD_ACCEPT}
        className="sr-only"
        disabled={isPending}
        onChange={(event) => {
          const file = event.target.files?.[0];
          setSelectedName(file?.name ?? null);
          setError(null);
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (isPending) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          if (!isPending) setDragActive(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isPending) setDragActive(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragActive(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          if (isPending) return;
          const file = event.dataTransfer.files?.[0];
          if (!file || !inputRef.current) return;
          const dt = new DataTransfer();
          dt.items.add(file);
          inputRef.current.files = dt.files;
          setSelectedName(file.name);
          setError(null);
        }}
        className={`relative flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition duration-300 ${dropZoneClass} ${isPending ? "pointer-events-none" : ""}`}
        aria-label="Upload a learning document"
        aria-busy={isPending}
      >
        {selectedName ? (
          <>
            <FileGlyph />
            <p className="mt-3 text-sm font-semibold text-white">Ready to import</p>
            <p className="mt-2 max-w-full truncate px-2 text-sm text-indigo-200">
              {selectedName}
            </p>
            {!isPending ? (
              <p className="mt-2 text-xs text-zinc-400">
                Click or drop another file to replace
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-white">Drop a file here</p>
            <p className="mt-1 text-xs text-zinc-400">
              .txt, .pdf, .docx supported · .epub coming soon
            </p>
          </>
        )}
      </div>

      <SourceImportActivity
        active={isPending}
        label="Processing your file…"
        onCancel={() => cancelImport(clearSelection)}
      />

      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isPending || !selectedName}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {isPending ? "Processing…" : "Upload and open reader"}
        </button>
        {selectedName && !isPending ? (
          <button
            type="button"
            onClick={clearSelection}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
          >
            Clear file
          </button>
        ) : null}
      </div>
    </form>
  );
}