import Link from "next/link";
import { he } from "@/lib/i18n/he";
import type { LegalDocument } from "@/lib/i18n/he-legal";
import { SiteFooter } from "@/components/layout/SiteFooter";

/** Turns the contact address inside a sentence into a mailto link. */
function WithEmail({ text }: { text: string }) {
  const email = he.legal.contactEmail;
  const i = text.indexOf(email);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <a href={`mailto:${email}`} className="text-brand-700 underline" dir="ltr">
        {email}
      </a>
      {text.slice(i + email.length)}
    </>
  );
}

export type LegalKind = "privacy" | "terms" | "accessibility";

/** A legal document (draft): title, update date, sections. Public, no sign-in needed. */
export function LegalPage({ kind }: { kind: LegalKind }) {
  const doc: LegalDocument = he.legal[kind];
  return (
    <div className="flex min-h-dvh flex-col">
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <Link href="/" className="text-brand-700 inline-flex min-h-11 items-center underline">
          {he.legal.backHome}
        </Link>
        <h1 className="mt-4 text-2xl font-bold">{doc.title}</h1>
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-amber-950" role="note">
          {he.legal.draftNotice}
        </p>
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
