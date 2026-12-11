/** Card text with optional bullets (owner, 2026-12-11: "never hesitate to use bullet points"):
 *  lines starting with "- " become a list; "- Term: rest" shows the term in bold. */
export function CardBody({ text }: { text: string }) {
  const blocks: ({ p: string } | { li: string[] })[] = [];
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*[-•]\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (m) {
      if (last && "li" in last) last.li.push(m[1]);
      else blocks.push({ li: [m[1]] });
    } else if (line.trim()) blocks.push({ p: line });
  }
  return (
    <div className="card__text">
      {blocks.map((b, i) =>
        "p" in b ? (
          <p key={i}>{b.p}</p>
        ) : (
          <ul key={i} className="card__list">
            {b.li.map((t, j) => {
              const k = t.match(/^([^:]{1,32}):\s+(.*)$/);
              return <li key={j}>{k ? <><b>{k[1]}:</b> {k[2]}</> : t}</li>;
            })}
          </ul>
        ),
      )}
    </div>
  );
}
