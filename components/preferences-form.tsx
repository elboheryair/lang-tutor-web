"use client";

import {
  savePreferences,
  type SavePreferencesInput,
} from "@/app/(authenticated)/profile/actions";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import {
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import {
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from "@/lib/ui-language";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

type PreferencesFormProps = {
  initialNickname: string;
  initialInterfaceLanguage: UiLanguageCode;
  initialShowHomeGoalCalendar: boolean;
  initialShowHomeDailyGoalProgress: boolean;
  initialDailyGoalsPreferences: DailyGoalsPreferences;
};

type FormSnapshot = SavePreferencesInput;

function snapshotFromProps(props: PreferencesFormProps): FormSnapshot {
  const goals = normalizeDailyGoalsPreferences(props.initialDailyGoalsPreferences);
  return {
    nickname: props.initialNickname,
    interfaceLanguage: props.initialInterfaceLanguage,
    showHomeGoalCalendar: props.initialShowHomeGoalCalendar,
    showHomeDailyGoalProgress: props.initialShowHomeDailyGoalProgress,
    eyeBreakEnabled: goals.eyeBreakEnabled,
    eyeBreakMinutes: goals.eyeBreakMinutes,
  };
}

function snapshotsEqual(a: FormSnapshot, b: FormSnapshot): boolean {
  return (
    a.nickname === b.nickname &&
    a.interfaceLanguage === b.interfaceLanguage &&
    a.showHomeGoalCalendar === b.showHomeGoalCalendar &&
    a.showHomeDailyGoalProgress === b.showHomeDailyGoalProgress &&
    a.eyeBreakEnabled === b.eyeBreakEnabled &&
    a.eyeBreakMinutes === b.eyeBreakMinutes
  );
}

function PreferencesSection({
  title,
  description,
  children,
  headingId,
}: {
  title: string;
  description: string;
  headingId: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="text-lg font-semibold text-white">
        {title}
      </h2>
      <p className="mt-2 text-sm text-zinc-400">{description}</p>
      <div className="mt-6 space-y-4">{children}</div>
    </section>
  );
}

const fieldClassName =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-white outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2";

const homeToggleClassName =
  "flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-zinc-950/40 px-3.5 py-3";

export function PreferencesForm(props: PreferencesFormProps) {
  const router = useRouter();
  const websiteLanguageId = useId();
  const generalHeadingId = useId();
  const homeHeadingId = useId();
  const wellnessHeadingId = useId();
  const eyeSliderId = useId();

  const [baseline, setBaseline] = useState(() => snapshotFromProps(props));
  const [nickname, setNickname] = useState(props.initialNickname);
  const [interfaceLanguage, setInterfaceLanguage] = useState(
    props.initialInterfaceLanguage,
  );
  const [showHomeGoalCalendar, setShowHomeGoalCalendar] = useState(
    props.initialShowHomeGoalCalendar,
  );
  const [showHomeDailyGoalProgress, setShowHomeDailyGoalProgress] = useState(
    props.initialShowHomeDailyGoalProgress,
  );
  const initialGoals = normalizeDailyGoalsPreferences(
    props.initialDailyGoalsPreferences,
  );
  const [eyeBreakEnabled, setEyeBreakEnabled] = useState(
    initialGoals.eyeBreakEnabled,
  );
  const [eyeBreakMinutes, setEyeBreakMinutes] = useState(
    initialGoals.eyeBreakMinutes,
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const next = snapshotFromProps(props);
    setBaseline(next);
    setNickname(next.nickname);
    setInterfaceLanguage(next.interfaceLanguage);
    setShowHomeGoalCalendar(next.showHomeGoalCalendar);
    setShowHomeDailyGoalProgress(next.showHomeDailyGoalProgress);
    setEyeBreakEnabled(next.eyeBreakEnabled);
    setEyeBreakMinutes(next.eyeBreakMinutes);
    setError(null);
  }, [
    props.initialNickname,
    props.initialInterfaceLanguage,
    props.initialShowHomeGoalCalendar,
    props.initialShowHomeDailyGoalProgress,
    props.initialDailyGoalsPreferences,
  ]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const currentSnapshot = useMemo<FormSnapshot>(
    () => ({
      nickname: nickname.trim(),
      interfaceLanguage,
      showHomeGoalCalendar,
      showHomeDailyGoalProgress,
      eyeBreakEnabled,
      eyeBreakMinutes,
    }),
    [
      nickname,
      interfaceLanguage,
      showHomeGoalCalendar,
      showHomeDailyGoalProgress,
      eyeBreakEnabled,
      eyeBreakMinutes,
    ],
  );

  const isDirty = !snapshotsEqual(currentSnapshot, baseline);
  const showActionBar = isDirty || isSaving || showSaved;

  const handleSave = useCallback(async () => {
    if (isSaving || !isDirty) return;

    setIsSaving(true);
    setError(null);
    setShowSaved(false);

    const result = await savePreferences(currentSnapshot);

    setIsSaving(false);

    if (!result.ok) {
      setError(result.error ?? "Could not save your preferences.");
      return;
    }

    setBaseline(currentSnapshot);
    setShowSaved(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setShowSaved(false), 2500);
    router.refresh();
  }, [currentSnapshot, isDirty, isSaving, router]);

  return (
    <>
      <div className="mt-8 max-w-2xl space-y-6 pb-28">
        <PreferencesSection
          headingId={generalHeadingId}
          title="General"
          description="Your display name and the language used for interface text across the app."
        >
          <div>
            <label
              htmlFor="preferences-nickname"
              className="block text-sm font-medium text-zinc-300"
            >
              Nickname
            </label>
            <input
              id="preferences-nickname"
              name="nickname"
              type="text"
              required
              maxLength={64}
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              className={fieldClassName}
              placeholder="Your display name"
            />
          </div>

          <div>
            <label
              htmlFor={websiteLanguageId}
              className="block text-sm font-medium text-zinc-300"
            >
              Website language
            </label>
            <p className="mt-1 text-xs text-zinc-500">
              Controls interface copy such as the philosophy card on your home
              dashboard.
            </p>
            <select
              id={websiteLanguageId}
              name="interface_language"
              value={interfaceLanguage}
              onChange={(event) =>
                setInterfaceLanguage(event.target.value as UiLanguageCode)
              }
              className={`${fieldClassName} appearance-none pr-10`}
            >
              {UI_LANGUAGE_OPTIONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </PreferencesSection>

        <PreferencesSection
          headingId={homeHeadingId}
          title="Home screen display"
          description="Choose which daily-goal widgets appear on your home dashboard."
        >
          <label className={homeToggleClassName}>
            <input
              type="checkbox"
              name="show_home_goal_calendar"
              checked={showHomeGoalCalendar}
              onChange={(event) => setShowHomeGoalCalendar(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-500 accent-indigo-500"
            />
            <span>
              <span className="block text-sm font-medium text-zinc-200">
                Show goal calendar on home
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                Displays your monthly daily-goal progress on the home dashboard.
              </span>
            </span>
          </label>

          <label className={homeToggleClassName}>
            <input
              type="checkbox"
              name="show_home_daily_goal_progress"
              checked={showHomeDailyGoalProgress}
              onChange={(event) =>
                setShowHomeDailyGoalProgress(event.target.checked)
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-500 accent-indigo-500"
            />
            <span>
              <span className="block text-sm font-medium text-zinc-200">
                Show daily goal progress bars on home
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                Displays today&apos;s progress toward each active daily goal
                below the calendar.
              </span>
            </span>
          </label>
        </PreferencesSection>

        <PreferencesSection
          headingId={wellnessHeadingId}
          title="Wellness"
          description="Keep your reading sessions comfortable while you practice."
        >
          <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-300">
            Eye protection
          </h3>

          <div className="rounded-xl border border-white/10 bg-zinc-950/40 px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-zinc-100">
                Reading break reminders
              </span>
              <ToggleSwitch
                checked={eyeBreakEnabled}
                ariaLabel="Eye protection break reminders"
                disabled={isSaving}
                onChange={setEyeBreakEnabled}
              />
            </div>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                eyeBreakEnabled
                  ? "mt-3 grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
              aria-hidden={!eyeBreakEnabled}
            >
              <div className="min-h-0 overflow-hidden">
                <label
                  htmlFor={eyeSliderId}
                  className="flex items-center justify-between text-xs text-zinc-500"
                >
                  <span>Remind me after</span>
                  <span className="font-medium text-indigo-200">
                    {eyeBreakMinutes} minutes of reading
                  </span>
                </label>
                <input
                  id={eyeSliderId}
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={eyeBreakMinutes}
                  disabled={!eyeBreakEnabled || isSaving}
                  onChange={(event) =>
                    setEyeBreakMinutes(Number(event.target.value))
                  }
                  className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-700 accent-indigo-500 disabled:opacity-60"
                />
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-zinc-400 italic">
              Rest your eyes: taking a brief break every 20 minutes reduces
              digital eye strain and keeps your focus sharp.
            </p>
          </div>
        </PreferencesSection>

        {error && !showActionBar ? (
          <p className="text-sm text-red-400" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {showActionBar ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-zinc-950/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
            <p className="text-sm text-zinc-400">
              {isSaving
                ? "Saving your preferences…"
                : showSaved
                  ? null
                  : isDirty
                    ? "You have unsaved changes"
                    : null}
            </p>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
              {error ? (
                <p className="text-sm text-red-400" role="alert">
                  {error}
                </p>
              ) : null}
              {showSaved && !isDirty && !isSaving ? (
                <p className="text-sm font-medium text-emerald-400" role="status">
                  Saved
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={!isDirty || isSaving}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-600/40 disabled:text-white/60"
              >
                {isSaving ? "Saving…" : "Save Preferences"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}