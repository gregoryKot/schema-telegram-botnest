// Список палитры ⌘K (CommandPalette.tsx): строки со знаком — язык знаков и здесь навигация, а не
// стрелка и молния у всех подряд (docs/design/APP_2026-11.md, «Меню, ⌘K»). Раздел — знак раздела
// (navLook.ts), быстрое действие — знак своей сущности (quickActionSign.ts), клиент —
// бледный кружок с инициалами, как в меню кабинета, переключение режима — Cluster («кто у руля»).
// Каждая строка — в группе с тихой меткой (Клиенты, Разделы, Справочник, Действия; быстрые действия
// без запроса — группами реестра). Под полем — что ищется и примеры запросов; пусто — PaperEmpty с чашкой,
// та же подсказка и примеры. Сборка строк — commandPalette/paletteRows.ts. Палитра — ленивый чанк.
// Строки — listbox: группа role="group", строка role="option"; фокус остаётся в поле (aria-activedescendant).
import { Fragment } from 'react';
import { SignArt } from './art/SignArt';
import { PaperEmpty } from './art/PaperEmpty';
import type { CmdMark, CmdRow } from './commandPalette/cmdRow';
import { Hit } from './commandPalette/Hit';
import { CMD_LIST_ID, cmdOptionId } from './commandPalette/listIds';
import { pressable } from '../utils/a11y';
import { Avatar } from './Avatar';
import { CrisisCard } from './CrisisCard';

export type { CmdMark, CmdRow };

function Mark({ mark }: { mark: CmdMark }) {
  if ('sign' in mark) return <span className="cmd-mark" aria-hidden="true"><SignArt sign={mark.sign} size="row" /></span>;
  return (
    <span className="cmd-mark" aria-hidden="true">
      <Avatar initials={mark.initials} className="cmd-avatar" />
    </span>
  );
}

/** Примеры запросов текстом с переносом: тап подставляет запрос в поле. */
function Examples({ examples, onExample }: { examples: string[]; onExample: (query: string) => void }) {
  if (examples.length === 0) return null;
  return (
    <div className="cmd-examples">
      <span className="ds-sub">Например:</span>
      {examples.map((e) => (
        <button key={e} type="button" className="ds-chip ds-chip--toggle cmd-example" onClick={() => onExample(e)}>{e}</button>
      ))}
    </div>
  );
}

/** Подряд идущие строки одной группы: [from, to) в общем списке. */
function groupRuns(rows: CmdRow[]): { group: string; from: number; to: number }[] {
  const runs: { group: string; from: number; to: number }[] = [];
  rows.forEach((row, i) => {
    const last = runs[runs.length - 1];
    if (last && last.group === row.group) last.to = i + 1;
    else runs.push({ group: row.group, from: i, to: i + 1 });
  });
  return runs;
}

export function CmdList({ rows, sel, onSelect, onRun, note, emptyText = 'Ничего не нашлось', searching = false, help, examples = [], onExample, highlight = '', fixedQuery, crisis = false }: {
  rows: CmdRow[];
  sel: number;
  onSelect: (i: number) => void;
  onRun: (row: CmdRow) => void;
  /** Пояснение над списком (клиенты скрыты показом экрана); с ним «Ничего не нашлось» не дублируется. */
  note?: string;
  /** Пустое состояние; на шаге «Кому дать задание» — про клиента. */
  emptyText?: string;
  /** Введён запрос: подсказка и примеры уходят из-под поля в пустое состояние. */
  searching?: boolean;
  /** Что ищется: «Клиенты, листы справочника, разделы и действия». */
  help?: string;
  examples?: string[];
  onExample?: (query: string) => void;
  /** Запрос, по которому показаны строки: совпадения в подписи и подзаголовке подсвечены. */
  highlight?: string;
  /** Запрос переведён из чужой раскладки: строка над списком говорит, по чему он показан. */
  fixedQuery?: string;
  /** В запросе кризисные слова: над строками — карточка с телефонами доверия (правило №7). */
  crisis?: boolean;
}) {
  const empty = rows.length === 0;
  const chips = onExample && (!searching || empty) && <Examples examples={examples} onExample={onExample} />;
  return (
    <div className="cmd-list">
      {crisis && <div className="cmd-crisis"><CrisisCard surface="search" compact /></div>}
      {!searching && help && <p className="ds-sub cmd-note">{help}</p>}
      {note && <p className="ds-sub cmd-note">{note}</p>}
      {fixedQuery && <p className="ds-sub cmd-note">Показаны результаты по запросу «{fixedQuery}»</p>}
      {empty && !note && <div className="cmd-empty"><PaperEmpty>{emptyText}</PaperEmpty></div>}
      {empty && searching && help && <p className="ds-sub cmd-note">Здесь ищутся: {help.toLowerCase()}</p>}
      {chips}
      <div id={CMD_LIST_ID} role="listbox" aria-label="Результаты поиска">
        {groupRuns(rows).map(({ group, from, to }) => (
          <div key={from} role="group" aria-label={group}>
            <p className="cmd-group" role="presentation">{group}</p>
            {rows.slice(from, to).map((row, at) => {
              const i = from + at;
              return (
                <Fragment key={i}>
                  <div
                    {...pressable(() => onRun(row))}
                    id={cmdOptionId(i)} role="option" aria-selected={i === sel} tabIndex={-1}
                    className={`ds-list-row ds-list-row--hover cmd-row${i === sel ? ' is-sel' : ''}`}
                    // Движение, а не вход мыши: прокрутка списка под неподвижной мышью выбор не перехватывает.
                    onMouseMove={() => { if (i !== sel) onSelect(i); }}
                  >
                    <Mark mark={row.mark} />
                    <span className="cmd-main">
                      <span className="cmd-label"><Hit text={row.label} query={highlight} /></span>
                      {row.sub && <span className="ds-sub cmd-sub"><Hit text={row.sub} query={highlight} /></span>}
                    </span>
                    {row.hint && <span className={row.hint.startsWith('⌘') ? 'ds-kbd kbd-hint' : 'ds-sub cmd-hint'}>{row.hint}</span>}
                  </div>
                  {row.after && <p className="ds-sub cmd-after" role="presentation">{row.after}</p>}
                </Fragment>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
