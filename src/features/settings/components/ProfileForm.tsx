"use client";

import { useActionState } from "react";
import { COMMON_TIMEZONES } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { FormMessage, SelectField, SubmitButton, TextField } from "@/components/ui";
import type { ProfileRow } from "@/types/database";
import { updateProfile } from "../actions";

export function ProfileForm({ profile }: { profile: ProfileRow }) {
  const [state, action] = useActionState(updateProfile, undefined);
  const zones: string[] = [...COMMON_TIMEZONES];
  if (!zones.includes(profile.timezone)) zones.unshift(profile.timezone);

  return (
    <form action={action} className="space-y-4">
      <TextField
        id="display_name"
        label={he.settings.displayName}
        defaultValue={profile.display_name}
        required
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
      <TextField
        id="focus_limit"
        type="number"
        inputMode="numeric"
        min={1}
        max={50}
        label={he.settings.focusLimit}
        hint={he.settings.focusLimitHint}
        defaultValue={profile.focus_limit}
        required
      />
      <TextField
        id="stuck_days"
        type="number"
        inputMode="numeric"
        min={1}
        max={365}
        label={he.settings.stuckDays}
        hint={he.settings.stuckDaysHint}
        defaultValue={profile.stuck_days}
        required
      />
      <fieldset className="border-line space-y-4 rounded-xl border p-4">
        <legend className="px-1 font-semibold">{he.settings.parkingSection}</legend>
        <p className="text-muted text-sm">{he.settings.parkingIntro}</p>
        <TextField
          id="parking_days"
          type="number"
          inputMode="numeric"
          min={0}
          max={90}
          label={he.settings.parkingDays}
          hint={he.settings.parkingDaysHint}
          defaultValue={profile.parking_days}
          required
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
        <TextField
          id="active_limit"
          type="number"
          inputMode="numeric"
          min={1}
          max={50}
          label={he.settings.activeLimit}
          hint={he.settings.activeLimitHint}
          defaultValue={profile.active_limit}
          required
        />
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
      <FormMessage message={state?.error} />
      <FormMessage tone="success" message={state?.success} />
      <SubmitButton>{he.common.save}</SubmitButton>
    </form>
  );
}
