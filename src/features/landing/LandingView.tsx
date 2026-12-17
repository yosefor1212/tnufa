import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { he } from "@/lib/i18n/he";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { buttonClasses } from "@/components/ui";
import { getPublicPlans, PricingPlans } from "@/features/billing";
import { LandingDemo } from "./LandingDemo";

const t = he.landing;
const section = "mx-auto w-full max-w-5xl px-4 py-10";

async function Plans() {
  return <PricingPlans plans={await getPublicPlans()} current={null} />;
}

/** The public home page (stage 4): value, the way from idea to plan, real screens, plans, FAQ. */
export function LandingView() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-line border-b bg-white">
        <nav
          aria-label={t.nav.label}
          className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-2"
        >
          <span className="text-xl font-bold">{he.app.name}</span>
          <span className="flex items-center gap-2">
            <Link
              href="/login"
              className="text-ink inline-flex min-h-11 items-center px-2 underline"
            >
              {t.nav.login}
            </Link>
            <Link href="/signup" className={buttonClasses("secondary")}>
              {t.nav.signup}
            </Link>
          </span>
        </nav>
      </header>
      <main id="main" className="flex-1">
        <section className={`${section} space-y-4 text-center`}>
          <h1 className="text-4xl leading-tight font-bold text-balance">{t.hero.title}</h1>
          <p className="text-muted mx-auto max-w-2xl text-lg text-balance">{t.hero.body}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className={buttonClasses("primary", "px-8")}>
              {t.hero.cta}
            </Link>
            <a href="#journey" className="text-ink inline-flex min-h-11 items-center underline">
              {t.hero.how}
            </a>
          </div>
          <p className="text-muted text-sm">{t.hero.note}</p>
        </section>

        <section className={section} aria-labelledby="value-title">
          <h2 id="value-title" className="mb-4 text-center text-2xl font-bold">
            {t.value.title}
          </h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {t.value.items.map((item) => (
              <li key={item.title} className="border-line rounded-3xl border bg-white p-5">
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="text-muted mt-1">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="journey" className={section} aria-labelledby="journey-title">
          <h2 id="journey-title" className="mb-4 text-center text-2xl font-bold">
            {t.journey.title}
          </h2>
          <ol className="grid gap-3 md:grid-cols-5">
            {t.journey.steps.map((step, i) => (
              <li key={step.title} className="border-line rounded-3xl border bg-white p-4">
                <span
                  aria-hidden="true"
                  className="bg-brand-900 mb-2 inline-flex size-8 items-center justify-center rounded-full font-bold text-white"
                >
                  {i + 1}
                </span>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="text-muted mt-1 text-sm">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={section} aria-labelledby="demo-title">
          <h2 id="demo-title" className="mb-1 text-center text-2xl font-bold">
            {t.demo.title}
          </h2>
          <p className="text-muted mb-4 text-center text-sm">{t.demo.note}</p>
          <LandingDemo />
        </section>

        <section className={section} aria-labelledby="shots-title">
          <h2 id="shots-title" className="mb-1 text-center text-2xl font-bold">
            {t.shots.title}
          </h2>
          <p className="text-muted mb-4 text-center text-sm">{t.shots.note}</p>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {t.shots.items.map((shot) => (
              <li key={shot.file} className="space-y-2 text-center">
                <Image
                  src={`/landing/${shot.file}.png`}
                  alt={shot.alt}
                  width={390}
                  height={780}
                  className="border-line mx-auto h-auto w-full rounded-3xl border"
                />
                <p className="text-sm font-medium">{shot.caption}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={section} aria-labelledby="plans-title">
          <h2 id="plans-title" className="mb-1 text-center text-2xl font-bold">
            {t.plans.title}
          </h2>
          <p className="text-muted mb-6 text-center">{t.plans.intro}</p>
          <Suspense fallback={null}>
            <Plans />
          </Suspense>
          <div className="bg-wash mt-6 rounded-3xl p-5">
            <h3 className="font-semibold">{t.plans.limitsTitle}</h3>
            <ul className="mt-2 list-disc space-y-1 ps-5">
              {t.plans.limits.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <Link
              href="/pricing"
              className="text-ink mt-2 inline-flex min-h-11 items-center underline"
            >
              {t.plans.more}
            </Link>
          </div>
        </section>

        <section className={section} aria-labelledby="faq-title">
          <h2 id="faq-title" className="mb-4 text-center text-2xl font-bold">
            {t.faq.title}
          </h2>
          <div className="space-y-2">
            {t.faq.items.map((item) => (
              <details key={item.q} className="border-line rounded-2xl border bg-white px-4">
                <summary className="min-h-11 cursor-pointer py-3 font-medium">{item.q}</summary>
                <p className="text-muted pb-3">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={`${section} space-y-3 text-center`}>
          <h2 className="text-2xl font-bold">{t.final.title}</h2>
          <p className="text-muted">{t.final.body}</p>
          <Link href="/signup" className={buttonClasses("primary", "px-8")}>
            {t.final.cta}
          </Link>
        </section>
      </main>
      <SiteFooter className="pb-6" />
    </div>
  );
}
