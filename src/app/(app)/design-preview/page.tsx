import { he } from "@/lib/i18n/he";
import "./design-board.css";

export const metadata = {
  title: he.designBoard.title,
  robots: { index: false, follow: false },
};

const t = he.designBoard;

function Swatch({ item, color }: { item: readonly string[]; color: string }) {
  return (
    <div className="db-swatch">
      <i style={{ background: color }} aria-hidden="true" />
      <span>
        {item[0]} <bdi dir="ltr">{item[1]}</bdi>
      </span>
    </div>
  );
}

function Chip({ label, color, status }: { label: string; color?: string; status?: boolean }) {
  return (
    <span
      className={`db-chip ${status ? "is-status" : ""} ${color ? "" : "is-plain"}`}
      style={color ? ({ "--c": color } as React.CSSProperties) : undefined}
    >
      {label}
    </span>
  );
}

export default function DesignPreviewPage() {
  const p = t.palette.items;
  const c = t.cards;
  return (
    <main className="db" id="main">
      <header className="grid gap-2">
        <h1>{t.title}</h1>
        <p className="db-muted">{t.intro}</p>
      </header>

      <section className="db-card" aria-labelledby="db-problem">
        <h2 id="db-problem">{t.problem.title}</h2>
        <p>{t.problem.body}</p>
        <p className="db-muted">
          {t.problem.before}: {t.problem.beforeValue} · {t.problem.after}: {t.problem.afterValue}
        </p>
      </section>

      <section className="db-card" aria-labelledby="db-palette">
        <h2 id="db-palette">{t.palette.title}</h2>
        <p className="db-muted">{t.palette.hint}</p>
        <h3>{t.palette.groups.base}</h3>
        <div className="db-grid">
          <Swatch item={p.bg} color="#F5F5F2" />
          <Swatch item={p.surface} color="#FFFFFF" />
          <Swatch item={p.ink} color="#1D2420" />
          <Swatch item={p.muted} color="#5B635E" />
          <Swatch item={p.line} color="#E2E3DE" />
        </div>
        <h3>{t.palette.groups.brand}</h3>
        <div className="db-grid">
          <Swatch item={p.brand} color="#15803D" />
          <Swatch item={p.brandSoft} color="#E8F4EC" />
        </div>
        <h3>{t.palette.groups.types}</h3>
        <div className="db-grid">
          <Swatch item={p.idea} color="#5B4FCF" />
          <Swatch item={p.business} color="#0B6A85" />
          <Swatch item={p.task} color="#3F4A45" />
          <Swatch item={p.habit} color="#A3275F" />
        </div>
        <h3>{t.palette.groups.status}</h3>
        <div className="db-grid">
          <Swatch item={p.late} color="#B91C1C" />
          <Swatch item={p.wait} color="#92400E" />
          <Swatch item={p.done} color="#15803D" />
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-types">
        <h2 id="db-types">{t.types.title}</h2>
        <p className="db-muted">{t.types.hint}</p>
        <div className="db-row">
          <Chip label={t.types.idea} color="#5B4FCF" />
          <Chip label={t.types.business} color="#0B6A85" />
          <Chip label={t.types.task} color="#3F4A45" />
          <Chip label={t.types.habit} color="#A3275F" />
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-states">
        <h2 id="db-states">{t.states.title}</h2>
        <p className="db-muted">{t.states.hint}</p>
        <div className="db-row">
          <Chip label={t.states.late} color="#B91C1C" status />
          <Chip label={t.states.wait} color="#92400E" status />
          <Chip label={t.states.done} color="#15803D" status />
          <Chip label={t.states.neutral} />
          <Chip label={t.states.neutral2} />
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-buttons">
        <h2 id="db-buttons">{t.buttons.title}</h2>
        <p className="db-muted">{t.buttons.hint}</p>
        <div className="db-row">
          <button type="button" className="db-btn db-primary">
            {t.buttons.action}
          </button>
          <button type="button" className="db-btn db-secondary">
            {t.buttons.secondary}
          </button>
          <button type="button" className="db-btn db-text">
            {t.buttons.text}
          </button>
        </div>
        <h3>{t.buttons.states.pressed}</h3>
        <div className="db-row">
          <button type="button" className="db-btn db-primary is-pressed">
            {t.buttons.primary}
          </button>
          <button type="button" className="db-btn db-secondary is-pressed">
            {t.buttons.secondary}
          </button>
          <button type="button" className="db-btn db-text is-pressed">
            {t.buttons.text}
          </button>
        </div>
        <h3>{t.buttons.states.disabled}</h3>
        <div className="db-row">
          <button type="button" className="db-btn db-primary" disabled>
            {t.buttons.primary}
          </button>
          <button type="button" className="db-btn db-secondary" disabled>
            {t.buttons.secondary}
          </button>
          <button type="button" className="db-btn db-secondary is-focus">
            {t.buttons.states.focus}
          </button>
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-scale">
        <h2 id="db-scale">{t.scale.title}</h2>
        <p className="db-muted">{t.scale.hint}</p>
        <h3>{t.scale.type}</h3>
        <ul className="grid gap-1">
          {t.scale.rows.map(([name, spec]) => (
            <li key={name} className="flex justify-between gap-3">
              <span>{name}</span>
              <bdi dir="ltr" className="db-muted">
                {spec}
              </bdi>
            </li>
          ))}
        </ul>
        <h3>{t.scale.space}</h3>
        <div className="db-space" aria-hidden="true">
          {t.scale.spaces.map((s) => (
            <span key={s} style={{ width: Number(s), height: Number(s) }} />
          ))}
        </div>
        <p className="db-muted">
          <bdi dir="ltr">{t.scale.spaces.join(" · ")}</bdi>
        </p>
      </section>

      <section aria-labelledby="db-cards" className="grid gap-3">
        <h2 id="db-cards">{t.cards.title}</h2>
        <div className="db-two">
          <div className="db-old" aria-label={`${c.taskTitle}: ${c.before}`}>
            <h3>
              {c.taskTitle} · {c.before}
            </h3>
            <strong>{c.task}</strong>
            <div className="flex flex-wrap gap-1">
              <span className="a">{c.late}</span>
              <span className="b">{c.taskItem}</span>
              <span className="c">{c.urgent}</span>
              <span className="d">{c.stageBefore}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button type="button">{c.doneAction}</button>
              <button type="button">{c.focus}</button>
            </div>
          </div>
          <div className="db-card db-task" aria-label={`${c.taskTitle}: ${c.after}`}>
            <h3>
              {c.taskTitle} · {c.after}
            </h3>
            <strong>{c.task}</strong>
            <div className="db-row">
              <Chip label={c.late} color="#B91C1C" status />
              <Chip label={c.taskItem} color="#0B6A85" />
            </div>
            <div className="db-row">
              <button type="button" className="db-btn db-primary">
                {c.doneAction}
              </button>
              <button type="button" className="db-btn db-text">
                {c.focus}
              </button>
            </div>
          </div>
        </div>
        <div className="db-two">
          <div className="db-old" aria-label={`${c.businessTitle}: ${c.before}`}>
            <h3>
              {c.businessTitle} · {c.before}
            </h3>
            <strong>{c.business}</strong>
            <div className="flex flex-wrap gap-1">
              <span className="b">{c.inWork}</span>
              <span className="c">{c.stageBefore}</span>
              <span className="d">{c.stuck}</span>
              <span className="a">{c.tasks}</span>
            </div>
            <button type="button">{c.open}</button>
          </div>
          <div className="db-card db-business" aria-label={`${c.businessTitle}: ${c.after}`}>
            <h3>
              {c.businessTitle} · {c.after}
            </h3>
            <strong>{c.business}</strong>
            <div className="db-row">
              <Chip label={c.stage} />
              <Chip label={c.stuck} color="#92400E" status />
            </div>
            <p className="db-muted">
              {c.goal}: {c.progress}
            </p>
            <div className="db-bar" aria-hidden="true">
              <span style={{ width: "60%" }} />
            </div>
            <button type="button" className="db-btn db-secondary">
              {c.open}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
