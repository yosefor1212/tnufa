import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { FormMessage, buttonClasses } from "@/components/ui";
import { AuthCard, SignOutButton } from "@/features/auth";
import type { InvitePreview } from "../types";
import { AcceptInviteButton } from "./AcceptInviteButton";

/** The page behind an invitation link: explains, then joins (or asks to sign in first). */
export function InviteView({ preview }: { preview: InvitePreview }) {
  const t = he.invite;
  const here = `/invite/${preview.token}`;
  const sameEmail =
    preview.currentEmail !== null &&
    preview.currentEmail.toLowerCase() === preview.email.toLowerCase();

  let body;
  if (preview.status !== "valid") {
    body = (
      <div className="space-y-4">
        <FormMessage message={t.errors[preview.status]} />
        <Link
          href={preview.currentEmail ? "/items" : "/login"}
          className={buttonClasses("secondary", "w-full")}
        >
          {preview.currentEmail ? he.today.toItems : t.login}
        </Link>
      </div>
    );
  } else {
    body = (
      <div className="space-y-4">
        <p className="text-lg">
          {t.intro(preview.inviterName, preview.itemName, he.members.roles[preview.role])}
        </p>
        <p className="text-muted text-sm">
          {t.sentTo("")}
          <bdi dir="ltr">{preview.email}</bdi>
        </p>
        {!preview.currentEmail ? (
          <>
            <p>{t.loginToAccept}</p>
            <div className="grid gap-2">
              <Link
                href={`/login?next=${encodeURIComponent(here)}`}
                className={buttonClasses("primary")}
              >
                {t.login}
              </Link>
              <Link
                href={`/signup?next=${encodeURIComponent(here)}&email=${encodeURIComponent(preview.email)}`}
                className={buttonClasses("secondary")}
              >
                {t.signup}
              </Link>
            </div>
          </>
        ) : sameEmail ? (
          <AcceptInviteButton token={preview.token} />
        ) : (
          <>
            <FormMessage message={t.errors.wrong_email(preview.email)} />
            <p className="text-muted text-sm">
              {t.loggedInAs("")}
              <bdi dir="ltr">{preview.currentEmail}</bdi>
            </p>
            <SignOutButton next={here} label={t.switchAccount} />
          </>
        )}
      </div>
    );
  }

  return <AuthCard title={t.title}>{body}</AuthCard>;
}
