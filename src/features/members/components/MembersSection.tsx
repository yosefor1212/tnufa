import { formatDate, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { canDo } from "@/lib/permissions";
import type { MemberRole } from "@/types/database";
import { getPendingInvites } from "../queries";
import { InviteForm } from "./InviteForm";
import { LeaveItemButton } from "./LeaveItemButton";
import { MemberControls } from "./MemberControls";
import { PendingInviteRow } from "./PendingInviteRow";

type Member = {
  userId: string;
  role: MemberRole;
  displayName: string;
  email: string;
  responsibility: string;
};

/** Participants of an item. The owner manages them; others can leave. */
export async function MembersSection({
  itemId,
  members,
  myRole,
  currentUserId,
  timeZone,
}: {
  itemId: string;
  members: Member[];
  myRole: MemberRole;
  currentUserId: string;
  timeZone: string;
}) {
  const m = he.members;
  const manage = canDo(myRole, "manageMembers");
  const pending = manage ? await getPendingInvites(itemId) : [];
  const order: Record<MemberRole, number> = { owner: 0, editor: 1, viewer: 2 };
  const sorted = [...members].sort(
    (a, b) => order[a.role] - order[b.role] || a.displayName.localeCompare(b.displayName, "he"),
  );

  return (
    <div className="space-y-5">
      <ul aria-label={m.section} className="divide-line divide-y">
        {sorted.map((p) => {
          const isMe = p.userId === currentUserId;
          return (
            <li key={p.userId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {p.displayName} {isMe ? <span className="text-muted">{m.you}</span> : null}
                </p>
                <p className="text-muted text-sm break-all" dir="ltr">
                  {p.email}
                </p>
                {p.responsibility && !(manage && p.role !== "owner") ? (
                  <p className="text-sm">{m.responsibilityLine(p.responsibility)}</p>
                ) : null}
              </div>
              {manage && p.role !== "owner" ? (
                <MemberControls
                  itemId={itemId}
                  userId={p.userId}
                  name={p.displayName}
                  role={p.role}
                  responsibility={p.responsibility}
                />
              ) : (
                <span className="bg-surface rounded-full px-3 py-1 text-sm">{m.roles[p.role]}</span>
              )}
            </li>
          );
        })}
      </ul>

      {manage ? (
        <>
          {pending.length ? (
            <section>
              <h3 className="font-semibold">{m.pendingTitle}</h3>
              <ul className="divide-line divide-y">
                {pending.map((inv) => (
                  <PendingInviteRow
                    key={inv.id}
                    itemId={itemId}
                    invite={inv}
                    untilText={formatDate(toLocalDate(inv.expiresAt, timeZone))}
                  />
                ))}
              </ul>
            </section>
          ) : null}
          <InviteForm itemId={itemId} />
        </>
      ) : (
        <LeaveItemButton itemId={itemId} />
      )}
    </div>
  );
}
