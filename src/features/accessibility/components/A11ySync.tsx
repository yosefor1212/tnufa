"use client";

import { useEffect } from "react";
import { saveA11yPrefs } from "../actions";
import { isDefault, parsePrefs } from "../prefs";
import { readLocal, setPrefs, setRemoteSave } from "../store";

/**
 * Signed in: changes are also saved in the profile. On a device with nothing saved yet the
 * profile's settings are applied; settings made here (e.g. on the login page) go to the profile.
 */
export function A11ySync({ saved }: { saved: unknown }) {
  useEffect(() => {
    setRemoteSave(saveA11yPrefs);
    const local = readLocal();
    const remote = parsePrefs(saved);
    if (!local && remote && !isDefault(remote)) setPrefs(remote, { remote: false });
    else if (local && JSON.stringify(local) !== JSON.stringify(remote)) void saveA11yPrefs(local);
    return () => setRemoteSave(null);
  }, [saved]);
  return null;
}
