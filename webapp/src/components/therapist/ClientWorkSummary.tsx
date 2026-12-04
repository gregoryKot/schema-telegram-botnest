import { getModeById, getSchemaById } from '../../../../shared/src/schemaTherapy/schemaTherapyData';
import { useNeedData } from '../../../../shared/src/needs/needData';
import { modeName } from '../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { techniqueJournal } from '../../../../shared/src/therapy/conceptGraph/techniqueJournal';
import { sessionJournal } from '../../../../shared/src/therapy/sessionWork/sessionJournal';
import { isEmptySummary, workSummary, type WorkSummaryTarget } from '../../../../shared/src/therapy/sessionWork/workSummary';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { fmtDate } from '../../utils/format';
import type { ClientDetail } from './clientSheetTypes';
import { GuideTerm } from './guide/GuideTerm';
import type { GuideTermRef } from './guide/guideTermContext';
import { clientConceptLinks } from './useClientConceptGraph';
import { TabFold } from './TabFold';
import { hasCustomMode, useCustomModeNames } from './useCustomModeNames';
import { useSessionWork } from './useSessionWork';

const times = (n: number) => `${n} ${pluralRu(n, 'раз', 'раза', 'раз')}`;

/**
 * «Что было сделано» на «Обзоре» (#1330): что делали на сессиях — сколько раз и
 * когда последний, и с какими режимами, схемами и потребностями работали. Тот
 * же журнал, что «На сессиях» во вкладке «Задания» (sessionJournal): пункты
 * итогов сессий и отметки «Делали сегодня». Видит только терапевт.
 */
export function ClientWorkSummary({ detail }: { detail: ClientDetail }) {
  const needData = useNeedData();
  const work = useSessionWork(detail);
  const customModes = useCustomModeNames(work.entries.some((e) => hasCustomMode(e.work)));
  const { source } = clientConceptLinks(detail);
  // Концептуализация не загрузилась — отметок нет, пункты итогов сессий остаются.
  const marksFailed = !!detail.conceptLoad?.failed;
  const summary = workSummary(sessionJournal(marksFailed ? [] : techniqueJournal(source), work.entries));

  // Режим или схема, которых больше нет в справочнике (и удалённый свой режим), строки не дают.
  // Имя — ссылка на запись справочника (у своего режима записи нет — текст), счётчик — текстом рядом.
  const named = (kind: GuideTermRef['kind'], list: WorkSummaryTarget[], name: (id: string) => string | undefined) =>
    list.flatMap((t) => { const n = name(t.id); return n ? [{ kind, id: t.id, name: n, count: t.count }] : []; });
  const withRows = [
    { label: 'Режимы', items: named('mode', summary.modes, (id) => {
      const name = (getModeById(id) ?? customModes.find((m) => m.id === id))?.name;
      return name && modeName({ name, alias: source.modeLinks.find((l) => l.modeId === id)?.alias.trim() ?? '' });
    }) },
    { label: 'Схемы', items: named('schema', summary.schemas, (id) => getSchemaById(id)?.name) },
    { label: 'Потребности', items: named('need', summary.needs, (id) => needData[id]?.name) },
  ].filter((row) => row.items.length > 0);

  // Пусто — блока нет (объяснять нечего); сбой загрузки показываем.
  if (isEmptySummary(summary) && !work.failed && !marksFailed) return null;
  const last = summary.done.reduce((max, row) => (row.lastDay > max ? row.lastDay : max), '');
  return (
    <TabFold title="Что было сделано" count={summary.done.length || undefined} sub={last ? `последнее ${fmtDate(last)}` : undefined} defaultOpen={work.failed || marksFailed}>
      <div className="ov-fold-stack">
        {summary.done.length > 0 && (
          <ul className="tk-done">
            {summary.done.map((row) => (
              <li key={row.key} className="tk-done-row">
                <span className="ds-list-title">{row.kind === 'technique' && row.refId ? <GuideTerm kind="technique" id={row.refId}>{row.title}</GuideTerm> : row.title}</span>
                <span className="ds-sub tk-done-meta">{times(row.count)} · {row.count > 1 ? 'последний — ' : ''}{fmtDate(row.lastDay)}</span>
              </li>
            ))}
          </ul>
        )}
        {withRows.map(({ label, items }) => (
          <div key={label}>
            <div className="ds-label">{label}</div>
            <ul className="tk-done-with">{items.map((t) => <li key={t.id}><GuideTerm kind={t.kind} id={t.id}>{t.name}</GuideTerm> — {times(t.count)}</li>)}</ul>
          </div>
        ))}
        {work.failed && <div className="ds-sub" role="status">Пункты из ранних записей сессий не загрузились — сводка неполная.</div>}
        {marksFailed && <div className="ds-sub" role="status">Отметки «Делали сегодня» не загрузились вместе с концептуализацией.</div>}
        {!isEmptySummary(summary) && <button type="button" className="ds-link tcp-more" onClick={() => detail.setClientTab('tasks')}>Журнал</button>}
      </div>
    </TabFold>
  );
}
