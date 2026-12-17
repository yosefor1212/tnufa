"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { he } from "@/lib/i18n/he";

/** "Whose tasks": all, mine, nobody's, or one participant's. Kept in the address (?assignee=). */
export function AssigneeFilterSelect({
  members,
  value,
}: {
  members: { userId: string; name: string }[];
  value: string;
}) {
  const t = he.stage4.assigneeFilter;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-medium">{t.label}</span>
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          if (e.currentTarget.value) next.set("assignee", e.currentTarget.value);
          else next.delete("assignee");
          const qs = next.toString();
          router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        }}
        className="border-line min-h-11 rounded-xl border bg-white px-3 text-base"
      >
        <option value="">{t.all}</option>
        <option value="me">{t.mine}</option>
        <option value="none">{t.nobody}</option>
        {members.map((m) => (
          <option key={m.userId} value={m.userId}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  );
}
