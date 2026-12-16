import Link from "next/link";
import { he } from "@/lib/i18n/he";
import type { LegalDocument } from "@/lib/i18n/he-legal";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ACCESSIBILITY_COORDINATOR } from "@/lib/accessibility-config";

/** Turns the contact address and the coordinator's phone inside a sentence into links. */
function WithEmail({ text }: { text: string }) {
  const links = [
    { value: he.legal.contactEmail, href: `mailto:${he.legal.contactEmail}` },
    { value: ACCESSIBILITY_COORDINATOR.phone, href: `tel:${ACCESSIBILITY_COORDINATOR.phoneIntl}` },
  ];
  for (const { value, href } of links) {
    const i = text.indexOf(value);
    if (i < 0) continue;
    return (
      <>
        <WithEmail text={text.slice(0, i)} />
        <a href={href} className="text-brand-700 underline" dir="ltr">
          {value}
        </a>
        <WithEmail text={text.slice(i + value.length)} />
      </>
    );
  }
  return text;
}

export type LegalKind = "privacy" | "terms" | "accessibility";

/** A legal document (privacy and terms are drafts; 17ה: the statement is not): title, update date, sections. Public, no sign-in needed. */
export function LegalPage({ kind }: { kind: LegalKind }) {
  const doc: LegalDocument = he.legal[kind];
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <Link href="/" className="text-brand-700 inline-flex min-h-11 items-center underline">
          {he.legal.backHome}
        </Link>
        <h1 className="mt-4 text-2xl font-bold">{doc.title}</h1>
        {kind === "accessibility" ? null : (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-amber-950" role="note">
            {he.legal.draftNotice}
          </p>
        )}
        <p className="text-muted mt-3 text-sm">
          {he.legal.updatedLabel} {doc.updated}
        </p>
        <p className="mt-6 leading-relaxed">{doc.intro}</p>
        {doc.sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-semibold">{section.heading}</h2>
            {section.paragraphs?.map((p) => (
              <p key={p} className="mt-2 leading-relaxed">
                <WithEmail text={p} />
              </p>
            ))}
            {section.items ? (
              <ul className="mt-2 list-disc space-y-1.5 ps-6 leading-relaxed">
                {section.items.map((item) => (
                  <li key={item}>
                    <WithEmail text={item} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </main>
      <SiteFooter className="pb-6" />
    </div>
  );
}
