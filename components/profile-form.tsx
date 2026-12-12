"use client";

import {
  updateProfile,
  type ProfileFormState,
} from "@/app/(authenticated)/profile/actions";
import {
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from "@/lib/ui-language";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId } from "react";

const initialState: ProfileFormState = {};

type ProfileFormProps = {
  initialNickname: string;
  initialInterfaceLanguage: UiLanguageCode;
  initialShowHomeGoalCalendar: boolean;
  initialShowHomeDailyGoalProgress: boolean;
};

export function ProfileForm({
  initialNickname,
  initialInterfaceLanguage,
  initialShowHomeGoalCalendar,
  initialShowHomeDailyGoalProgress,
}: ProfileFormProps) {
  const router = useRouter();
  const selectId = useId();
  const [state, formAction, pending] = useActionState(
    updateProfile,
    initialState,
  );

  useEffect(() => {
    if (state.success) {
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <form
      key={`${initialNickname}-${initialInterfaceLanguage}-${initialShowHomeGoalCalendar}-${initialShowHomeDailyGoalProgress}`}
      action={formAction}
      className="mt-8 max-w-md space-y-4"
    >
      <div>
        <label
          htmlFor="nickname"
          className="block text-sm font-medium text-zinc-300"
        >
          Nickname
        </label>
        <input
          id="nickname"
          name="nickname"
          type="text"
          required
          maxLength={64}
          defaultValue={initialNickname}
          className="mt-1.5 w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-white outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
          placeholder="Your display name"
        />
      </div>

      <div>
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-zinc-300"
        >
          Website language
        </label>
        <p className="mt-1 text-xs text-zinc-500">
          Controls interface copy such as the philosophy card on your home
          dashboard.
        </p>
        <select
          id={selectId}
          name="interface_language"
          defaultValue={initialInterfaceLanguage}
          className="mt-1.5 w-full appearance-none rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 pr-10 text-white outline-none ring-indigo-500 transition focus:border-indigo-500 focus:ring-2"
        >
          {UI_LANGUAGE_OPTIONS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-zinc-950/40 px-3.5 py-3">
          <input
            type="checkbox"
            name="show_home_goal_calendar"
            value="true"
            defaultChecked={initialShowHomeGoalCalendar}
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
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-zinc-950/40 px-3.5 py-3">
          <input
            type="checkbox"
            name="show_home_daily_goal_progress"
            value="true"
            defaultChecked={initialShowHomeDailyGoalProgress}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-500 accent-indigo-500"
          />
          <span>
            <span className="block text-sm font-medium text-zinc-200">
              Show daily goal progress bars on home
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
              Displays today&apos;s progress toward each active daily goal below
              the calendar.
            </span>
          </span>
        </label>
      </div>

      {state.error && (
        <p className="text-sm text-red-400" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-sm text-emerald-400" role="status">
          Profile saved.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}