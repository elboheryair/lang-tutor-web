"use client";

import { importDocumentFromUrl } from "@/app/(authenticated)/learn/source/actions";
import { SourceImportActivity } from "@/components/learn/source-import-activity";
import { useCancellableImport } from "@/components/learn/use-cancellable-import";
import { FormEvent, useRef } from "react";

export function UrlImportForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const { error, isPending, runImport, cancelImport, setError } =
    useCancellableImport();

  function clearPage() {
    formRef.current?.reset();
    if (urlInputRef.current) {
      urlInputRef.current.value = "";
    }
    setError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const url = (formData.get("url") as string | null)?.trim() ?? "";
    if (!url) {
      setError("Paste a URL to import.");
      return;
    }

    runImport(() => importDocumentFromUrl({}, formData), {
      onReset: clearPage,
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className={`space-y-4 ${isPending ? "source-import-form-active" : ""}`}
    >
      <div>
        <label htmlFor="source-url" className="block text-sm font-medium text-zinc-300">
          Article or page URL
        </label>
        <input
          ref={urlInputRef}
          id="source-url"
          name="url"
          type="url"
          required
          disabled={isPending}
          placeholder="https://example.com/article"
          className={`mt-1.5 w-full rounded-xl border bg-zinc-900 px-3.5 py-2.5 text-white outline-none transition focus:ring-2 disabled:opacity-60 ${
            isPending
              ? "border-indigo-400/40 ring-2 ring-indigo-400/15"
              : "border-white/15 ring-indigo-500 focus:border-indigo-500"
          }`}
        />
      </div>

      <SourceImportActivity
        active={isPending}
        label="Fetching page content…"
        onCancel={() => cancelImport(clearPage)}
      />

      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {isPending ? "Importing…" : "Import and open reader"}
        </button>
      </div>
    </form>
  );
}