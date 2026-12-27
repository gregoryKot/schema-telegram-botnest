import { useTr } from '../../utils/addressForm';
import { Check } from '../art/PaperArtSigns';
import { ClientEmptyState } from './ClientEmptyState';
import { ASSIGN_TEMPLATES, type AssignPreset } from './assignTemplates';

/** Заданий нет: одна кнопка; клиенту с аккаунтом — ещё готовые шаблоны (офлайн-клиенту они не подходят). */
export function ClientTasksEmpty({ offline, onAssign }: { offline: boolean; onAssign: (preset?: AssignPreset) => void }) {
  const tr = useTr();
  return (
    <ClientEmptyState art={Check} title="Заданий пока нет" action="Выдать задание" onAction={() => onAssign()}
      text={offline
        ? tr('Запиши, о чём договорились до следующей встречи', 'Запишите, о чём договорились до следующей встречи')
        : tr('Выбери готовое или напиши своё', 'Выберите готовое или напишите своё')}>
      {!offline && (
        <div className="tk-empty-chips">
          {ASSIGN_TEMPLATES.map((t) => <button key={t.title} type="button" title={t.sub} onClick={() => onAssign(t.preset)}>{t.title}</button>)}
        </div>
      )}
    </ClientEmptyState>
  );
}
