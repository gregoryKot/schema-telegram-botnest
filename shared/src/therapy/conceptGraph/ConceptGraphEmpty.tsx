import { useTr } from '../../utils/addressForm';
import { useConceptPaper } from './conceptPaper';

export const EMPTY_START_LABEL = 'Отметить схемы';

/**
 * Пустая схема случая: одно главное действие вместо пунктирных заготовок. «Отметить схемы»
 * открывает тот же выбор, что «+ схема». Вид даёт сайт (`paper.Empty`); в картинку схемы не идёт.
 */
export function ConceptGraphEmpty({ onStart }: { onStart: () => void }) {
  const Empty = useConceptPaper()?.Empty;
  const tr = useTr();
  // Откуда ещё берутся схемы: отметка «Про клиента» на копинге в «Справочнике» (#1484)
  const text = tr(
    'Отмечай в Справочнике «Про клиента» — это появится здесь',
    'Отмечайте в Справочнике «Про клиента» — это появится здесь',
  );
  return (
    <div data-export-skip data-concept-empty>
      {Empty ? (
        <Empty
          title="Схема случая пока пустая"
          text={text}
          action={EMPTY_START_LABEL}
          onAction={onStart}
        />
      ) : (
        <button type="button" className="ds-btn" onClick={onStart}>
          {EMPTY_START_LABEL}
        </button>
      )}
    </div>
  );
}
