import type { ExternalPricePlatform } from './externalPricePlatforms';

/** После смены цены — список площадок, где она вписана руками, со ссылками на страницу правки. */
export function PriceSyncReminder({ price, platforms, onDone }: {
  price: string;
  platforms: ExternalPricePlatform[];
  onDone: () => void;
}) {
  if (platforms.length === 0) return null;
  return (
    <div role="status" className="adm-report">
      <p style={{ margin: '0 0 8px', font: 'var(--type-caption)', color: 'var(--text)' }}>
        На сайте теперь {price}. На этих площадках цена вписана вручную — её нужно поменять и там:
      </p>
      <ul style={{ margin: 0, paddingLeft: 'var(--space-20)', font: 'var(--type-caption)' }}>
        {platforms.map((p) => (
          <li key={p.url}>
            <a href={p.url} target="_blank" rel="noreferrer" className="u-link">{p.name}</a>
            <span className="u-faint"> — {p.where}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onDone} className="ds-btn ds-btn--secondary u-mt12">
        Готово, поменяно
      </button>
    </div>
  );
}
