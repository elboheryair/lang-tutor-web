"use client";

import { checkLineRecording } from "@/lib/reader/speech/check-line-recording";
import { READER_SHORTCUTS } from "@/lib/reader/shortcuts";
import { ShortcutTooltip } from "@/components/learn/reader/shortcut-tooltip";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

type RecordLineDialogProps = {
  open: boolean;
  expectedLine: string;
  languageCode: string;
  onYes: () => void;
  onNo: () => void;
  onCancel: () => void;
};

const ACTIONS = ["yes", "no", "cancel"] as const;

type ActiveCapture = {
  stream: MediaStream;
  mediaRecorder: MediaRecorder;
  audioContext: AudioContext;
  analyser: AnalyserNode;
  chunks: BlobPart[];
  animationFrameId: number | null;
};

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function releaseCapture(capture: ActiveCapture | null) {
  if (!capture) return;
  if (capture.animationFrameId !== null) {
    cancelAnimationFrame(capture.animationFrameId);
  }
  if (capture.mediaRecorder.state !== "inactive") {
    capture.mediaRecorder.stop();
  }
  capture.stream.getTracks().forEach((track) => track.stop());
  if (capture.audioContext.state !== "closed") {
    void capture.audioContext.close();
  }
}

function hintForCheck(
  result: Awaited<ReturnType<typeof checkLineRecording>>,
): { message: string | null; suggestYes: boolean | null } {
  if (result.status === "unavailable") {
    if (result.reason === "no_vosk_model") {
      return {
        message:
          "Automatic repeat check is not available for this language yet — please answer yourself.",
        suggestYes: null,
      };
    }
    if (result.reason === "model_missing") {
      return {
        message:
          "On-device speech check is not installed yet — run npm run speech-models:download, then restart the dev server.",
        suggestYes: null,
      };
    }
    return { message: null, suggestYes: null };
  }
  if (result.soundsLikeMatch) {
    return {
      message:
        "On-device check: sounds like a good match. We highlighted Yes — change it if you disagree.",
      suggestYes: true,
    };
  }
  return {
    message:
      "On-device check: not close enough to the line. We highlighted No — change it if you disagree.",
    suggestYes: false,
  };
}

export function RecordLineDialog({
  open,
  expectedLine,
  languageCode,
  onYes,
  onNo,
  onCancel,
}: RecordLineDialogProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [isCheckingLine, setIsCheckingLine] = useState(false);
  const [checkHint, setCheckHint] = useState<string | null>(null);

  const yesRef = useRef<HTMLButtonElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captureRef = useRef<ActiveCapture | null>(null);
  const openRef = useRef(open);
  const checkGenerationRef = useRef(0);

  const showEvaluation = open && !isRecording;

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const runLineCheck = useCallback(
    (blob: Blob) => {
      const generation = checkGenerationRef.current + 1;
      checkGenerationRef.current = generation;
      setIsCheckingLine(true);
      setCheckHint(null);

      void checkLineRecording(blob, expectedLine, languageCode).then(
        (result) => {
          if (!openRef.current || checkGenerationRef.current !== generation) {
            return;
          }
          const { message, suggestYes } = hintForCheck(result);
          setCheckHint(message);
          setIsCheckingLine(false);
          if (suggestYes === true) {
            setActiveIndex(0);
            requestAnimationFrame(() => yesRef.current?.focus());
          } else if (suggestYes === false) {
            setActiveIndex(1);
            requestAnimationFrame(() => noRef.current?.focus());
          } else {
            setActiveIndex(0);
            requestAnimationFrame(() => yesRef.current?.focus());
          }
        },
      );
    },
    [expectedLine, languageCode],
  );

  const finalizeStop = useCallback(() => {
    const capture = captureRef.current;
    if (!capture) {
      setIsRecording(false);
      return;
    }
    captureRef.current = null;

    const { mediaRecorder, chunks, stream, audioContext } = capture;

    const handleStopped = () => {
      mediaRecorder.removeEventListener("stop", handleStopped);
      if (capture.animationFrameId !== null) {
        cancelAnimationFrame(capture.animationFrameId);
        capture.animationFrameId = null;
      }
      stream.getTracks().forEach((track) => track.stop());
      if (audioContext.state !== "closed") {
        void audioContext.close();
      }

      const mimeType = mediaRecorder.mimeType || "audio/webm";
      const blob = new Blob(chunks, { type: mimeType });
      setIsRecording(false);
      runLineCheck(blob);
    };

    mediaRecorder.addEventListener("stop", handleStopped);
    if (mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    } else {
      handleStopped();
    }
  }, [runLineCheck]);

  const stopRecording = useCallback(() => {
    if (!captureRef.current) return;
    finalizeStop();
  }, [finalizeStop]);

  const cleanupAndCancel = useCallback(() => {
    releaseCapture(captureRef.current);
    captureRef.current = null;
    setIsRecording(false);
    setMicNotice(null);
    setIsCheckingLine(false);
    setCheckHint(null);
    checkGenerationRef.current += 1;
    onCancel();
  }, [onCancel]);

  useLayoutEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    setMicNotice(null);
    setIsCheckingLine(false);
    setCheckHint(null);
    checkGenerationRef.current += 1;
    setIsRecording(true);
  }, [open]);

  useEffect(() => {
    if (!open) {
      releaseCapture(captureRef.current);
      captureRef.current = null;
      setIsRecording(false);
      setMicNotice(null);
      setIsCheckingLine(false);
      setCheckHint(null);
      checkGenerationRef.current += 1;
      return;
    }

    let aborted = false;

    async function startCapture() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setMicNotice("Microphone access is not available in this browser.");
        setActiveIndex(0);
        setIsRecording(false);
        requestAnimationFrame(() => yesRef.current?.focus());
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (aborted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        const mimeType = pickRecorderMimeType();
        const mediaRecorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        const chunks: BlobPart[] = [];
        mediaRecorder.addEventListener("dataavailable", (event) => {
          if (event.data.size > 0) chunks.push(event.data);
        });

        const audioContext = new AudioContext();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const capture: ActiveCapture = {
          stream,
          mediaRecorder,
          audioContext,
          analyser,
          chunks,
          animationFrameId: null,
        };
        captureRef.current = capture;

        const canvas = canvasRef.current;
        const timeData = new Uint8Array(analyser.fftSize);

        const drawWaveform = () => {
          if (!captureRef.current) return;
          capture.animationFrameId = requestAnimationFrame(drawWaveform);

          analyser.getByteTimeDomainData(timeData);
          if (!canvas) return;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          const { width, height } = canvas;
          ctx.clearRect(0, 0, width, height);

          const barCount = 32;
          const barWidth = width / barCount - 2;
          const sliceSize = Math.floor(timeData.length / barCount);

          for (let i = 0; i < barCount; i += 1) {
            let sum = 0;
            const start = i * sliceSize;
            for (let j = 0; j < sliceSize; j += 1) {
              const value = timeData[start + j] ?? 128;
              sum += Math.abs(value - 128);
            }
            const amplitude = sum / sliceSize / 128;
            const barHeight = Math.max(4, amplitude * height * 0.9);
            const x = i * (barWidth + 2);
            const y = (height - barHeight) / 2;

            ctx.fillStyle = "rgb(52, 211, 153)";
            ctx.fillRect(x, y, barWidth, barHeight);
          }
        };

        drawWaveform();
        mediaRecorder.start();
        stopRef.current?.focus();
      } catch {
        if (aborted) return;
        setMicNotice(
          "Could not access the microphone. You can still answer the repeat check below.",
        );
        setActiveIndex(0);
        setIsRecording(false);
        requestAnimationFrame(() => yesRef.current?.focus());
      }
    }

    void startCapture();

    return () => {
      aborted = true;
      releaseCapture(captureRef.current);
      captureRef.current = null;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (isRecording) {
        if (event.key === " ") {
          event.preventDefault();
          stopRecording();
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          cleanupAndCancel();
        }
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + ACTIONS.length) % ACTIONS.length);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % ACTIONS.length);
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        if (isCheckingLine) return;
        const action = ACTIONS[activeIndex];
        if (action === "yes") onYes();
        else if (action === "no") onNo();
        else onCancel();
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    open,
    isRecording,
    activeIndex,
    isCheckingLine,
    onYes,
    onNo,
    onCancel,
    stopRecording,
    cleanupAndCancel,
  ]);

  useEffect(() => {
    if (!showEvaluation) return;
    if (activeIndex === 0) yesRef.current?.focus();
    else if (activeIndex === 1) noRef.current?.focus();
    else cancelRef.current?.focus();
  }, [activeIndex, showEvaluation]);

  if (!open) return null;

  const focusRing =
    "ring-2 ring-indigo-400 ring-offset-2 ring-offset-zinc-900";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-transparent p-4"
      role="presentation"
      onClick={isRecording ? cleanupAndCancel : onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-dialog-title"
        className="w-full max-w-sm rounded-2xl border border-white/20 bg-zinc-900 p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="record-dialog-title" className="text-lg font-semibold text-white">
          Repeat check
        </h2>

        {isRecording ? (
          <div className="mt-4">
            <div className="flex items-center gap-2 text-sm text-emerald-400">
              <span
                className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-red-500"
                aria-hidden
              />
              Recording…
            </div>
            <canvas
              ref={canvasRef}
              width={280}
              height={72}
              className="mt-3 w-full rounded-lg bg-zinc-950"
              aria-hidden
            />
            <p className="mt-2 text-xs text-zinc-500">
              Press Space or click Stop when you finish repeating the line.
            </p>
            <div className="mt-5">
              <ShortcutTooltip label="Stop recording" shortcut="Space">
                <button
                  ref={stopRef}
                  type="button"
                  onClick={stopRecording}
                  className={`w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 ${focusRing}`}
                >
                  Stop recording
                </button>
              </ShortcutTooltip>
            </div>
          </div>
        ) : (
          <>
            {micNotice ? (
              <p className="mt-3 text-sm text-amber-300/90" role="status">
                {micNotice}
              </p>
            ) : null}
            {isCheckingLine ? (
              <p className="mt-3 text-sm text-zinc-400" role="status">
                Checking your repeat on this device…
              </p>
            ) : null}
            {!isCheckingLine && checkHint ? (
              <p className="mt-3 text-sm text-sky-300/90" role="status">
                {checkHint}
              </p>
            ) : null}
            <p className="mt-3 text-sm text-zinc-300">
              Did you succeed in repeating this line?
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              Use {READER_SHORTCUTS.modalMove} to choose,{" "}
              {READER_SHORTCUTS.modalConfirm} to confirm.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ShortcutTooltip label="Yes" shortcut={READER_SHORTCUTS.modalConfirm}>
                <button
                  ref={yesRef}
                  type="button"
                  disabled={isCheckingLine}
                  onClick={onYes}
                  className={`rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 ${
                    activeIndex === 0 ? focusRing : ""
                  }`}
                >
                  Yes
                </button>
              </ShortcutTooltip>
              <ShortcutTooltip label="No" shortcut={READER_SHORTCUTS.modalConfirm}>
                <button
                  ref={noRef}
                  type="button"
                  disabled={isCheckingLine}
                  onClick={onNo}
                  className={`rounded-xl bg-zinc-700 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                    activeIndex === 1 ? focusRing : ""
                  }`}
                >
                  No
                </button>
              </ShortcutTooltip>
              <ShortcutTooltip label="Cancel" shortcut="Esc">
                <button
                  ref={cancelRef}
                  type="button"
                  disabled={isCheckingLine}
                  onClick={onCancel}
                  className={`rounded-xl border border-white/20 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 ${
                    activeIndex === 2 ? focusRing : ""
                  }`}
                >
                  Cancel
                </button>
              </ShortcutTooltip>
            </div>
          </>
        )}
      </div>
    </div>
  );
}