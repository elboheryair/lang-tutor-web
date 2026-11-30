"use client";

import { deleteSavedDocument } from "@/app/(authenticated)/learn/source/actions";
import type { ImportActionState } from "@/app/(authenticated)/learn/source/actions";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";

type RunImportOptions = {
  onReset: () => void;
};

export function useCancellableImport() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const generationRef = useRef(0);

  const cancelImport = useCallback((onReset: () => void) => {
    generationRef.current += 1;
    onReset();
    setError(null);
  }, []);

  const runImport = useCallback(
    (
      task: () => Promise<ImportActionState>,
      { onReset }: RunImportOptions,
    ) => {
      setError(null);
      const generation = generationRef.current + 1;
      generationRef.current = generation;

      startTransition(async () => {
        const result = await task();
        if (generationRef.current !== generation) {
          if (result.documentId) {
            await deleteSavedDocument(result.documentId);
          }
          return;
        }
        if (result.documentId) {
          onReset();
          router.push(`/learn/reader?documentId=${result.documentId}`);
          return;
        }
        if (result.error) {
          setError(result.error);
        }
      });
    },
    [router],
  );

  return {
    error,
    isPending,
    runImport,
    cancelImport,
    setError,
  };
}