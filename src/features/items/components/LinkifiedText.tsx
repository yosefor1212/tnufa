import { splitLinks } from "../linkify";

/** Free text with URLs turned into clickable links. Keeps line breaks. */
export function LinkifiedText({ text }: { text: string }) {
  return (
    <p className="leading-relaxed break-words whitespace-pre-wrap">
      {splitLinks(text).map((part, i) =>
        part.kind === "link" ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="text-brand-700 underline underline-offset-2"
          >
            {part.value}
          </a>
        ) : (
          <span key={i}>{part.value}</span>
        ),
      )}
    </p>
  );
}
