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
      <FormMessage message={state?.error} />
      <FormMessage tone="success" message={state?.success} />
      <SubmitButton>{he.common.save}</SubmitButton>
    </form>
  );
}
