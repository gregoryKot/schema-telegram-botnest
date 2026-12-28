// Всё, что «Мои паттерны» открывает поверх экрана для схемы или режима: экран паттерна (PatternSheet),
// статус карточки для строки списка и упражнение режима для плиток «Карты режимов». Вынесено из
// SchemasSection (правило №10). source — записи, уже прочитанные экраном (профиль: useAboutMe).
import { useMemo, useState, type ReactNode } from 'react';
import { api } from '../../api';
import { PatternSheet } from '../../components/patternSheet/PatternSheet';
import { ModeExOverlay } from './ModeExOverlay';
import { usePatternEntries, type PatternEntriesSource } from './usePatternEntries';
import { usePatternStatus } from '../../../../shared/src/pattern/usePatternStatus';
import { schemaEntryCounts, modeEntryCounts } from '../../../../shared/src/pattern/patternStatus';
import { weekSchemaFrequency, weekModeFrequency, weekModeSummary, weekPatternTop } from '../../../../shared/src/pattern/patternsSummary';
import type { MyCardsKind } from '../../../../shared/src/pattern/useMyCards';
export function usePatternLayer(source?: PatternEntriesSource, onClosed?: () => void) {
  const [pattern, setPattern] = useState<{ kind: MyCardsKind; id: string } | null>(null);
  const [exModeId, setExModeId] = useState<string | null>(null);
  const entries = usePatternEntries(source);
  const schemaStatus = usePatternStatus('schema', schemaEntryCounts(entries.schemaEntries), api);
  const modeStatus = usePatternStatus('mode', modeEntryCounts(entries.modeEntries), api);
  const pick = (kind?: MyCardsKind) => (kind === 'mode' ? modeStatus : schemaStatus);
  const open = pick(pattern?.kind);
  const { schemaEntries, modeEntries, ready } = entries;
  // Недельная сводка считается по загруженным записям; до загрузки — пусто, не выдумка.
  const week = useMemo(() => {
    const now = new Date();
    return {
      schemaFreq: weekSchemaFrequency(schemaEntries, now),
      modeFreq: weekModeFrequency(modeEntries, now),
      modeTop: weekModeSummary(modeEntries, now),
      top: weekPatternTop(schemaEntries, modeEntries, now),
    };
  }, [schemaEntries, modeEntries]);

  // Пока заметки или записи не загрузились (или загрузка упала), «карточка пока пустая» была бы враньём.
  const statusOf = (kind: MyCardsKind) => ({ filled: new Set(pick(kind).items.map((i) => i.id)), statusFor: ready && !pick(kind).loading && !pick(kind).failed ? pick(kind).statusFor : undefined });
  const layer: ReactNode = (
    <>
      {pattern && (
        <PatternSheet
          kind={pattern.kind}
          id={pattern.id}
          items={open.items}
          loading={open.loading}
          failed={open.failed}
          reload={open.reload}
          entries={entries}
          onClose={() => { setPattern(null); onClosed?.(); }}
        />
      )}
      {exModeId && <ModeExOverlay modeId={exModeId} onBack={() => setExModeId(null)} />}
    </>
  );
  return {
    layer,
    openPattern: (kind: MyCardsKind, id: string) => setPattern({ kind, id }),
    openModeEx: setExModeId,
    ...week,
    entriesReady: ready, entriesFailed: entries.failed === true, retryEntries: entries.retry,
    hasEntries: schemaEntries.length + modeEntries.length > 0,
    statusOf,
  };
}
