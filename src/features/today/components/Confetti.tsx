/** A few falling pieces over the "day done" card (17ג). Decorative only (aria-hidden). */
const COLORS = ["bg-lime", "bg-white", "bg-amber-300", "bg-idea-600"];

export function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className={`tnufa-confetti absolute top-0 block h-2 w-1.5 rounded-sm ${COLORS[i % COLORS.length]}`}
          style={
            {
              insetInlineStart: `${(i * 37) % 100}%`,
              animationDelay: `${(i % 6) * 90}ms`,
              "--spin": `${((i % 5) - 2) * 160}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
