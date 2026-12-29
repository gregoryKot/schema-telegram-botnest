import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { PageHeader } from '../PageHeader';

interface Props {
  /** Всего клиентов и встреч сегодня — одной строкой над заголовком; ноль встреч не пишется. */
  counts: { total: number; sessions: number };
  formVisible: boolean;
  onToggle: () => void;
}

/** Шапка «Клиенты»: общая PageHeader. Счёт — в надписи над именем: под именем он на телефоне вставал бы ниже
 *  кнопки и сдвигал список, когда загрузится. При открытой форме «+ Новый» нет. */
export function ClientListHero({ counts, formVisible, onToggle }: Props) {
  const { total, sessions } = counts;
  const text = [total > 0 && `${total} в работе`, sessions > 0 && `${sessions} ${pluralRu(sessions, 'встреча', 'встречи', 'встреч')} сегодня`]
    .filter(Boolean).join('\u00a0· ');
  return (
    <PageHeader eyebrow={text || 'Практика'} title="Клиенты"
      main={!formVisible && <button type="button" className="ds-btn tc-hero-add" aria-label="Новый клиент" onClick={onToggle}>+ Новый</button>} />
  );
}
