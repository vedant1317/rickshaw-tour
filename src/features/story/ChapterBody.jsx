// The content of one chapter. Shared by the in-world panel and the full list view.
export default function ChapterBody({ chapter, headingId, HeadingTag = 'h2', headingRef }) {
  const { kicker, title, role, summary, stats, bullets, groups, tags, links, note } = chapter
  return (
    <>
      <p className="eyebrow">{kicker}</p>
      <HeadingTag id={headingId} ref={headingRef} tabIndex={-1} className="chapter__title">
        {title}
      </HeadingTag>
      {role && <p className="chapter__role">{role}</p>}
      <p className="chapter__summary">{summary}</p>
      {stats && (
        <dl className="stats">
          {stats.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {bullets && (
        <ul className="bullets">
          {bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}
      {groups && (
        <div className="groups">
          {groups.map((g) => (
            <div key={g.name}>
              <h3>{g.name}</h3>
              <ul className="tags">
                {g.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {tags && (
        <ul className="tags" aria-label="Stack">
          {tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {links && (
        <ul className="links">
          {links.map((l) => (
            <li key={l.href + l.label}>
              <a href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="chapter__note">{note}</p>}
    </>
  )
}
