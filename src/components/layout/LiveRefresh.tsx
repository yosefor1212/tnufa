"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

type Watch = { table: "tasks" | "items" | "item_members"; filter?: string };

/**
 * Re-renders the page when watched rows change (e.g. a participant completes
 * a task). Uses Supabase Realtime, which only delivers rows the user may see.
 * If Realtime is unavailable nothing breaks: data still updates on refresh.
 */
export function LiveRefresh({ channel, watch }: { channel: string; watch: Watch[] }) {
  const router = useRouter();
  const key = JSON.stringify(watch);

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 400);
    };
    let ch = supabase.channel(channel);
    for (const w of JSON.parse(key) as Watch[]) {
      ch = ch.on(
        "postgres_changes",
        { event: "*", schema: "public", table: w.table, ...(w.filter ? { filter: w.filter } : {}) },
        refresh,
      );
    }
    ch.subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(ch);
    };
  }, [channel, key, router]);

  return null;
}
