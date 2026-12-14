import Link from "next/link";
import { he } from "@/lib/i18n/he";

/** Temporary legal text; the owner will replace it (spec section 3). */
export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const title = kind === "privacy" ? he.legal.privacyTitle : he.legal.termsTitle;
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/" className="text-brand-700 underline">
        {he.common.back}
      </Link>
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
      <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
        {he.legal.placeholderNotice}
      </p>
      <div className="mt-6 space-y-4 leading-relaxed">
        {kind === "privacy" ? (
          <>
            <p>
              תנופה שומרת את המידע שהזנת (פרטי חשבון, פריטים, משימות והיסטוריה) כדי להפעיל את השירות
              בלבד.
            </p>
            <p>
              המידע לא נמכר ולא מועבר לצד שלישי, למעט ספקי התשתית שמאחסנים אותו (Supabase ו־Vercel).
            </p>
            <p>אפשר לייצא את כל הנתונים או למחוק את החשבון בכל עת ממסך ההגדרות.</p>
          </>
        ) : (
          <>
            <p>השימוש בתנופה ניתן כמו שהוא (AS IS), בלי התחייבות לזמינות רציפה.</p>
            <p>
              האחריות לתוכן שמוזן לאפליקציה היא על המשתמש. אין להשתמש בשירות לפעילות בלתי חוקית.
            </p>
            <p>התנאים עשויים להתעדכן, והודעה על כך תופיע באפליקציה.</p>
          </>
        )}
      </div>
    </main>
  );
}
