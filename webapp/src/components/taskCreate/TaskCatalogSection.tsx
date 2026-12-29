// «Из справочника» в листе «Новое задание» (TaskCreateSheet, только терапевту): текстовые задания без экрана в
// приложении — их можно дать и клиенту без аккаунта. Данные — shared/tasks/catalog (пункты «Между сессиями»
// справочника); «Взять» отдаёт листу текст «Своего задания» и id записи, дальше текст можно дописать.
// Названия в «Когда давать» открывают раздел, откуда текст (TaskCatalogRow), — лист режима или схемы (useConceptGuide).
import { useMemo, useState } from 'react';
import { haptic } from '../../haptic';
import { useGuide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { pickForm, useAddressForm } from '../../utils/addressForm';
import { buildTaskCatalog, customTaskText, searchTaskCatalog } from '../../../../shared/src/tasks/catalog/taskCatalog';
import type { CatalogSource } from '../../../../shared/src/tasks/catalog/catalogSources';
import { useConceptGuide } from '../therapist/guide/useConceptGuide';
import { CatalogRow } from './TaskCatalogRow';
import { SearchEmpty } from '../art/PaperEmpty';

export function TaskCatalogSection({ onTake }: { onTake: (text: string, catalogId: string) => void }) {
  const form = useAddressForm();
  const texts = useGuide();
  const guide = useConceptGuide();
  const openSource = (source: CatalogSource) => {
    haptic.select();
    if (source.kind === 'mode') guide.actions.onOpenMode(source.id);
    else guide.actions.onOpenSchema(source.id);
  };
  const catalog = useMemo(
    () => (texts ? buildTaskCatalog(texts, (ty, vy) => pickForm(form, ty, vy)) : []),
    [texts, form],
  );
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const groups = searchTaskCatalog(catalog, query);
  const empty = texts === undefined
    ? <div className="ds-sub" role="status">Загружаем справочник…</div>
    : texts === null
      ? <p className="ds-empty" role="status">Справочник не загрузился — задания появятся после перезагрузки страницы.</p>
      : <SearchEmpty />;

  return (
    <section className="sk-field sk-cat" aria-label="Задания из справочника">
      <div className="ds-label">Из справочника</div>
      <p className="ds-sub sk-cat-lead">
        Задания из «Между сессиями» справочника: клиент делает их без приложения. «Взять» подставит текст в «Своё задание» — его можно дописать. Рядом с заданием клиент увидит «зачем». Режим или схема в «Когда давать» откроет свой раздел справочника.
      </p>
      <input
        type="search" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80}
        placeholder="Найти по названию" aria-label="Найти задание в справочнике" className="ds-input ds-input--search"
      />
      {groups.length === 0 && empty}
      {groups.map((group) => (
        <div key={group.id} className="sk-cat-group">
          <div className="ds-sub sk-cat-group-title">{group.title}</div>
          <ul className="sk-cat-list">
            {group.items.map((task) => (
              <CatalogRow
                key={task.id} task={task} open={openId === task.id}
                onToggle={() => { haptic.select(); setOpenId(openId === task.id ? null : task.id); }}
                onTake={(variant) => { haptic.select(); setOpenId(null); onTake(customTaskText({ title: task.title, text: variant.text }), task.id); }}
                onOpenSource={openSource}
              />
            ))}
          </ul>
        </div>
      ))}
      {guide.sheets}
    </section>
  );
}
