import { pluralRu } from '../../../../shared/src/utils/pluralRu';

interface Props {
  /** Всего клиентов и встреч сегодня — одной строкой под заголовком; ноль встреч не пишется. */
  counts: { total: number; sessions: number };
  formVisible: boolean;
  onToggle: () => void;
}

/** Шапка «Клиенты»: eyebrow, serif-заголовок, строка «6 в работе · 3 встречи сегодня»
 *  и компактная акцентная «+ Новый»; при открытой форме (у неё своя «Создать») — тихая. */
export function ClientListHero({ counts, formVisible, onToggle }: Props) {
  const { total, sessions } = counts;
  const text = [total > 0 && `${total} в работе`, sessions > 0 && `${sessions} ${pluralRu(sessions, 'встреча', 'встречи', 'встреч')} сегодня`]
    .filter(Boolean).join('\u00a0· ');
  return (
    <div className="pp-block pp-block--head tc-hero">
      <div className="tc-hero-line">
        <div className="pp-hero-body tc-hero-title">
          <div className="ds-eyebrow">Практика</div>
          <h1 className="pp-hero-title">Клиенты</h1>
          {text && <p className="pp-hero-text tc-counts">{text}</p>}
        </div>
        <button type="button" className={formVisible ? 'ds-btn ds-btn--secondary tc-hero-add' : 'ds-btn tc-hero-add'}
          aria-label="Новый клиент" aria-expanded={formVisible} onClick={onToggle}>
          + Новый
        </button>
      </div>
    </div>
  );
}
