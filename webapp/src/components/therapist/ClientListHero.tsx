import { pluralRu } from '../../../../shared/src/utils/pluralRu';

interface Props {
  /** Всего клиентов, встреч сегодня, требуют внимания — счётчики строкой; 0 у двух последних не пишется. */
  counts: { total: number; sessions: number; attention: number };
  formVisible: boolean;
  onToggle: () => void;
}

/** Шапка «Клиенты» (#1840, П1) — как у «Сегодня» клиента: eyebrow, serif-заголовок, счётчики строкой
 *  и одна залитая «+ Новый клиент»; на телефоне и при открытой форме (у неё своя «Создать») — тихая. */
export function ClientListHero({ counts, formVisible, onToggle }: Props) {
  const { total, sessions, attention } = counts;
  return (
    <div className="pp-block pp-block--head tc-hero">
      <div className="tc-hero-line">
        <div className="tc-hero-title">
          <div className="ds-eyebrow">Практика</div>
          <h1 className="pp-hero-title">Клиенты</h1>
        </div>
        <button className={formVisible ? 'ds-btn ds-btn--secondary tc-hero-add' : 'ds-btn ds-btn--lg tc-hero-add'}
          aria-label="Новый клиент" aria-expanded={formVisible} onClick={onToggle}>
          {/* одна обёртка: gap флекса ds-btn не встаёт между «Новый» и «клиент» */}
          <span>+ Новый<span className="tc-hero-add-tail"> клиент</span></span>
        </button>
      </div>
      {total > 0 && (
        <div className="tc-counts">
          <span className="tc-count-total"><b>{total}</b> в работе</span>
          {sessions > 0 && <span><b>{sessions}</b> {pluralRu(sessions, 'встреча', 'встречи', 'встреч')} сегодня</span>}
          {attention > 0 && <span className="tc-count-warn"><b>{attention}</b> {pluralRu(attention, 'требует', 'требуют', 'требуют')} внимания</span>}
        </div>
      )}
    </div>
  );
}
