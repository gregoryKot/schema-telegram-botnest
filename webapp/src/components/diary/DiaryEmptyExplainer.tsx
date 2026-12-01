import { ScenePebbleLaid } from '../art/AppScenes';
import { EntitySheet } from '../paper/EntitySheet';
import { ENTITY_LOOK, type EntityId } from '../../../../shared/src/theme/entityLook';
import { DIARY_HUB_INTRO } from '../../../../shared/src/diary/diaryExplainers';
import type { DiaryFilter } from '../../sections/diary/diaryModel';
import '../../styles/client-diary-empty.css';
import { glue } from '../../../../shared/src/utils/typo';

// Пустая лента «Записей» (b11): новичку — сцена «первая страница» на бумаге страницы (ScenePebbleLaid filled=0:
// чистый лист, камешки ждут рядом гнёздами; «Записано» кладёт первый на лист — «ничего нет» и «получилось» не
// одна картинка, ревью g3) и одна фраза «зачем» (кнопка «Записать» — в шапке), пустой «Дневник» — та же сцена;
// пустые «Трекер» и «Случаи» — лист своей сущности со знаком (Strokes, Ribbon).
const TITLE: Record<DiaryFilter, string> = { all: 'Пока ни одной записи', diary: 'Записей дневника пока нет', case: 'Разборов пока нет', tracker: 'Отметок трекера пока нет' };
const CASE_INTRO = 'Разбор — три коротких вопроса про момент, когда что-то зацепило. Со второго разбора режима видно, что повторяется.';
const TRACKER_INTRO = 'Трекер — пять коротких вопросов про базовые потребности, минута в день. Через 3–5 дней видно, что питает, а чего не хватает.';
const INTRO: Record<Exclude<DiaryFilter, 'diary'>, string> = { all: DIARY_HUB_INTRO, tracker: TRACKER_INTRO, case: CASE_INTRO };
const FOOT: Record<'case' | 'tracker', string> = {
  tracker: 'Первая отметка — плитка «Трекер» на главной.',
  case: 'Первый разбор — плитка «Что случилось» на главной.',
};
const LOOK: Record<'case' | 'tracker', EntityId> = { case: 'case', tracker: 'tracker' };
// Кнопка вместо отсылки «на главную»: сразу открывает отметку трекера или разбор (onStart от раздела).
const START: Record<'case' | 'tracker', string> = { tracker: 'Отметить сегодня', case: 'Разобрать случай' };

export function DiaryEmptyExplainer({ filter, onStart }: { filter: DiaryFilter; onStart?: () => void }) {
  return (
    <div className="cd-empty-stack">
      {filter === 'all' || filter === 'diary' ? (
        <div className="cd-empty">
          <div className="cd-empty-scene" aria-hidden="true"><ScenePebbleLaid hue={ENTITY_LOOK.diary.hue} filled={0} /></div>
          <div className="cd-empty-body"><h2 className="cd-empty-title">{glue(TITLE[filter])}</h2>{filter === 'all' && <p className="cd-empty-sub">{glue(INTRO.all)}</p>}</div>
        </div>
      ) : (
        <EntitySheet look={LOOK[filter]} title={TITLE[filter]} sub={INTRO[filter]} meta={onStart ? undefined : glue(FOOT[filter])}>
          {onStart && <button type="button" className="ds-btn cd-empty-start" onClick={onStart}>{START[filter]}</button>}
        </EntitySheet>
      )}
    </div>
  );
}
