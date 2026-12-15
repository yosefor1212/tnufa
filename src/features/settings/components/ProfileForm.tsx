"use client";

import { shortTime } from "@/lib/dates";
import { DEFAULT_WORK_END, DEFAULT_WORK_START } from "@/lib/planning";
import { COMMON_TIMEZONES } from "@/lib/dates";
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

export function ProfileForm({ profile }: { profile: ProfileRow }) {
  const { state, pending, onSubmit, ref } = useFormAction(updateProfile);
  const zones: string[] = [...COMMON_TIMEZONES];
  if (!zones.includes(profile.timezone)) zones.unshift(profile.timezone);

  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <TextField
        id="display_name"
        label={he.settings.displayName}
        defaultValue={profile.display_name}
        required
        error={state?.fieldErrors?.display_name}
        maxLength={80}
      />
      <TextField
        id="email"
        label={he.settings.email}
        defaultValue={profile.email}
        dir="ltr"
        disabled
      />
      <SelectField
        id="timezone"
        label={he.settings.timezone}
        hint={he.settings.timezoneHint}
        defaultValue={profile.timezone}
        dir="ltr"
      >
        {zones.map((z) => (
          <option key={z} value={z}>
            {z}
          </option>
        ))}
      </SelectField>
      <SelectField
        id="week_start"
        label={he.settings.weekStart}
        defaultValue={String(profile.week_start)}
      >
        {he.weekdays.map((day, i) => (
          <option key={day} value={i}>
            {day}
          </option>
        ))}
      </SelectField>
      <NumberField
        id="focus_limit"
        label={he.settings.focusLimit}
        hint={he.settings.focusLimitHint}
        defaultValue={profile.focus_limit}
        required
        error={state?.fieldErrors?.focus_limit}
      />
      <NumberField
        id="stuck_days"
        label={he.settings.stuckDays}
        hint={he.settings.stuckDaysHint}
        defaultValue={profile.stuck_days}
        required
        error={state?.fieldErrors?.stuck_days}
      />
      <fieldset className="border-line space-y-4 rounded-xl border p-4">
        <legend className="px-1 font-semibold">{he.settings.parkingSection}</legend>
        <p className="text-muted text-sm">{he.settings.parkingIntro}</p>
        <NumberField
          id="parking_days"
          label={he.settings.parkingDays}
          hint={he.settings.parkingDaysHint}
          defaultValue={profile.parking_days}
          required
          error={state?.fieldErrors?.parking_days}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="parking_score_unlock"
            defaultChecked={profile.parking_score_unlock}
            className="accent-brand-600 size-5"
          />
          {he.settings.parkingScoreUnlock}
        </label>
        <NumberField
          id="active_limit"
          label={he.settings.activeLimit}
          hint={he.settings.activeLimitHint}
          defaultValue={profile.active_limit}
          required
          error={state?.fieldErrors?.active_limit}
        />
      </fieldset>
      <fieldset className="border-line space-y-4 rounded-xl border p-4">
        <legend className="px-1 font-semibold">{he.planning.workHours.section}</legend>
        <p className="text-muted text-sm">{he.planning.workHours.intro}</p>
        <div className="flex flex-wrap gap-4">
          <TextField
            id="work_start"
            type="time"
            step={900}
            label={he.planning.workHours.start}
            defaultValue={shortTime(profile.work_start ?? DEFAULT_WORK_START)}
            required
            error={state?.fieldErrors?.work_start}
          />
          <TextField
            id="work_end"
            type="time"
            step={900}
            label={he.planning.workHours.end}
            defaultValue={shortTime(profile.work_end ?? DEFAULT_WORK_END)}
            required
            error={state?.fieldErrors?.work_end}
          />
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          name="weekly_email"
          defaultChecked={profile.weekly_email}
          className="accent-brand-600 size-5"
        />
        {he.settings.weeklyEmail}
      </label>
      <FormMessage tone="success" message={state?.success} />
      <SubmitButton pending={pending}>{he.common.save}</SubmitButton>
    </form>
  );
}
