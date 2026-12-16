import { he } from "@/lib/i18n/he";
import "./design-board.css";

export const metadata = {
  title: he.designBoard.title,
  robots: { index: false, follow: false },
};

const t = he.designBoard;

type IconName = "idea" | "business" | "task" | "habit" | "wait" | "late" | "done";

const PATHS: Record<IconName, string> = {
  idea: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  business: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  task: "M5 4h14v16H5zM9 9h6M9 13h6",
  habit: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  wait: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  late: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v6M12 16.5v.5",
  done: "M5 12.5l4.5 4.5L19 7.5",
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="db-ic"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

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

function Chip({ label, icon, kind }: { label: string; icon?: IconName; kind?: "late" | "done" }) {
  return (
    <span className={`db-chip ${kind ? `is-${kind}` : ""}`}>
      {icon ? <Icon name={icon} /> : null}
      {label}
    </span>
  );
}

function Row({
  icon,
  title,
  meta,
  kind,
}: {
  icon: IconName;
  title: string;
  meta: string;
  kind?: "late" | "wait" | "done";
}) {
  return (
    <li
      className={`db-item ${kind === "late" ? "is-late" : ""} ${kind === "done" ? "is-done" : ""}`}
    >
      {icon === "idea" ? null : (
        <span className={`db-check ${kind === "done" ? "is-on" : ""}`} aria-hidden="true">
          {kind === "done" ? <Icon name="done" /> : null}
        </span>
      )}
      <Icon name={kind === "wait" ? "wait" : kind === "late" ? "late" : icon} />
      <div className="db-grow">
        <div className="db-title">{title}</div>
        <div className={`db-meta ${kind === "late" ? "is-late" : ""}`}>{meta}</div>
      </div>
    </li>
  );
}

export default function DesignPreviewPage() {
  const p = t.palette.items;
  const c = t.cards;
  const d = t.today;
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
        <h3>{t.palette.groups.accent}</h3>
        <div className="db-grid">
          <Swatch item={p.brand} color="#15803D" />
          <Swatch item={p.late} color="#B91C1C" />
        </div>
        <h3>{t.palette.groups.base}</h3>
        <div className="db-grid">
          <Swatch item={p.bg} color="#F6F6F4" />
          <Swatch item={p.surface} color="#FFFFFF" />
          <Swatch item={p.ink} color="#1F2421" />
          <Swatch item={p.muted} color="#5C625E" />
          <Swatch item={p.line} color="#E3E4E0" />
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-types">
        <h2 id="db-types">{t.types.title}</h2>
        <div className="db-row">
          <Chip label={t.types.idea} icon="idea" />
          <Chip label={t.types.business} icon="business" />
          <Chip label={t.types.task} icon="task" />
          <Chip label={t.types.habit} icon="habit" />
        </div>
      </section>

      <section className="db-card" aria-labelledby="db-states">
        <h2 id="db-states">{t.states.title}</h2>
        <p className="db-muted">{t.states.hint}</p>
        <div className="db-row">
          <Chip label={t.states.late} icon="late" kind="late" />
          <Chip label={t.states.wait} icon="wait" />
          <Chip label={t.states.done} icon="done" kind="done" />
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

      <section aria-labelledby="db-today" className="grid gap-3">
        <h2 id="db-today">{d.title}</h2>
        <div className="db-hero">
          <h3>{d.next}</h3>
          <div className="db-title">{d.rows.late}</div>
          <div className="db-meta is-late">{d.rows.lateMeta}</div>
          <button type="button" className="db-btn db-primary">
            {d.start}
          </button>
        </div>
        <ul className="db-list" aria-label={d.list}>
          <Row icon="task" title={d.rows.late} meta={d.rows.lateMeta} kind="late" />
          <Row icon="task" title={d.rows.task} meta={d.rows.taskMeta} />
          <Row icon="task" title={d.rows.wait} meta={d.rows.waitMeta} kind="wait" />
          <Row icon="idea" title={d.rows.idea} meta={d.rows.ideaMeta} />
          <Row icon="habit" title={d.rows.habit} meta={d.rows.habitMeta} />
          <Row icon="task" title={d.rows.done} meta={d.rows.doneMeta} kind="done" />
        </ul>
        <div className="db-row">
          <button type="button" className="db-btn db-secondary">
            {d.add}
          </button>
        </div>
      </section>

      <section aria-labelledby="db-cards" className="grid gap-3">
        <h2 id="db-cards">{c.title}</h2>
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
          <div className="db-card" aria-label={`${c.taskTitle}: ${c.after}`}>
            <h3>
              {c.taskTitle} · {c.after}
            </h3>
            <strong>{c.task}</strong>
            <div className="db-row">
              <Chip label={c.late} icon="late" kind="late" />
              <Chip label={c.taskItem} icon="business" />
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
          <div className="db-card" aria-label={`${c.businessTitle}: ${c.after}`}>
            <h3>
              {c.businessTitle} · {c.after}
            </h3>
            <strong>{c.business}</strong>
            <div className="db-row">
              <Chip label={c.stage} icon="business" />
              <Chip label={c.stuck} icon="wait" />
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
