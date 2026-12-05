import type { ExternalPricePlatform } from './externalPricePlatforms';

/** После смены цены — список площадок, где она вписана руками, со ссылками на страницу правки. */
export function PriceSyncReminder({ price, platforms, onDone }: {
  price: string;
  platforms: ExternalPricePlatform[];
  onDone: () => void;
}) {
  if (platforms.length === 0) return null;
  return (
    <div role="status" style={{ marginTop: 12, padding: '12px 14px', border: '1px solid var(--line-strong)', borderRadius: 'var(--r-10)' }}>
      <p style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--text)' }}>
        На сайте теперь {price}. На этих площадках цена вписана вручную — её нужно поменять и там:
      </p>
      <ul style={{ margin: 0, paddingLeft: 'var(--space-20)', fontSize: 14, lineHeight: 1.5 }}>
        {platforms.map((p) => (
          <li key={p.url}>
            <a href={p.url} target="_blank" rel="noreferrer" className="u-link">{p.name}</a>
            <span className="u-faint"> — {p.where}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onDone} className="u-link"
        style={{ minHeight: 44, marginTop: 2, background: 'none', border: 'none', padding: 0, fontFamily: 'inherit', fontSize: 13, cursor: 'pointer' }}>
        Готово, поменяно
      </button>
    </div>
  );
}
