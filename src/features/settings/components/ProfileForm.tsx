"use client";

import type { ReactNode } from "react";
import { COMMON_TIMEZONES, shortTime } from "@/lib/dates";
import type { FormResult } from "@/lib/forms";
import { DEFAULT_WORK_END, DEFAULT_WORK_START } from "@/lib/planning";
import { he } from "@/lib/i18n/he";
import {
  FormErrors,
  FormMessage,
  NumberField,
  SelectField,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
import type { ProfileRow } from "@/types/database";
import { updateProfile } from "../actions";

/**
 * 17ז: settings come in groups, each with its own small form and "שמירה". The server saves only
 * the fields a form sends (parseProfileForm), so one group never overwrites another.
 */
function SettingsForm({
  children,
  secondary = false,
}: {
  children: (errors: NonNullable<FormResult["fieldErrors"]>) => ReactNode;
  /** 18: one primary button per screen, so the later groups of a screen save with a quiet button. */
  secondary?: boolean;
}) {
  const { state, pending, onSubmit, ref } = useFormAction(updateProfile);
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      {children(state?.fieldErrors ?? {})}
      <FormMessage tone="success" message={state?.success} />
      <SubmitButton pending={pending} variant={secondary ? "secondary" : "primary"}>
        {he.common.save}
      </SubmitButton>
    </form>
  );
}

/** Name, email, time zone (by place, "ישראל"), the first day of the week. */
export function AccountForm({ profile }: { profile: ProfileRow }) {
  const t = he.settings;
  const zones: string[] = [...COMMON_TIMEZONES];
  if (!zones.includes(profile.timezone)) zones.unshift(profile.timezone);
  return (
    <SettingsForm>
      {(errors) => (
        <>
          <TextField
            id="display_name"
            label={t.displayName}
            defaultValue={profile.display_name}
            required
            error={errors.display_name}
            maxLength={80}
          />
          <TextField id="email" label={t.email} defaultValue={profile.email} dir="ltr" disabled />
          <SelectField
            id="timezone"
            label={t.timezone}
            hint={t.timezoneHint}
            defaultValue={profile.timezone}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {t.zones[z] ?? z}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="week_start"
            label={t.weekStart}
            defaultValue={String(profile.week_start)}
          >
            {he.weekdays.map((day, i) => (
              <option key={day} value={i}>
                {day}
              </option>
            ))}
          </SelectField>
        </>
      )}
    </SettingsForm>
  );
}

/** How I work: one limit for items in the works, "stuck", and new ideas waiting. */
export function WorkForm({ profile }: { profile: ProfileRow }) {
  const t = he.settings;
  return (
    <SettingsForm secondary>
      {(errors) => (
        <>
          <NumberField
            id="active_limit"
            label={t.focusLimit}
            hint={t.focusLimitHint}
            defaultValue={profile.active_limit}
            required
            error={errors.active_limit}
          />
          <NumberField
            id="stuck_days"
            label={t.stuckDays}
            hint={t.stuckDaysHint}
            defaultValue={profile.stuck_days}
            required
            error={errors.stuck_days}
          />
          <fieldset className="border-line space-y-4 rounded-xl border p-4">
            <legend className="px-1 font-semibold">{t.parkingSection}</legend>
            <p className="text-muted text-sm">{t.parkingIntro}</p>
            <NumberField
              id="parking_days"
              label={t.parkingDays}
              hint={t.parkingDaysHint}
              defaultValue={profile.parking_days}
              required
              error={errors.parking_days}
            />
            <input type="hidden" name="parking_shown" value="1" />
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                name="parking_score_unlock"
                defaultChecked={profile.parking_score_unlock}
                className="accent-brand-600 size-5"
              />
              {t.parkingScoreUnlock}
            </label>
          </fieldset>
        </>
      )}
    </SettingsForm>
  );
}

/** Working hours ("plan my day" and the calendar). */
export function WorkHoursForm({ profile }: { profile: ProfileRow }) {
  const w = he.planning.workHours;
  return (
    <SettingsForm secondary>
      {(errors) => (
        <>
          <p className="text-muted text-sm">{w.intro}</p>
          <div className="flex flex-wrap gap-4">
            <TextField
              id="work_start"
              type="time"
              step={900}
              label={w.start}
              defaultValue={shortTime(profile.work_start ?? DEFAULT_WORK_START)}
              required
              error={errors.work_start}
            />
            <TextField
              id="work_end"
              type="time"
              step={900}
              label={w.end}
              defaultValue={shortTime(profile.work_end ?? DEFAULT_WORK_END)}
              required
              error={errors.work_end}
            />
          </div>
        </>
      )}
    </SettingsForm>
  );
}

/** The weekly summary email. */
export function WeeklyEmailForm({ profile }: { profile: ProfileRow }) {
  return (
    <SettingsForm secondary>
      {() => (
        <>
          <input type="hidden" name="weekly_email_shown" value="1" />
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name="weekly_email"
              defaultChecked={profile.weekly_email}
              className="accent-brand-600 size-5"
            />
            {he.settings.weeklyEmail}
          </label>
        </>
      )}
    </SettingsForm>
  );
}
