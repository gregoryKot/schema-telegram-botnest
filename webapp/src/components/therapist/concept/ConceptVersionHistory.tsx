import { useState } from 'react';
import { fmtDate, momentDayKey } from '../../../utils/format';
import { GuideTerm } from '../guide/GuideTerm';
import { SCHEMA_DOMAINS, MODE_GROUPS, getModeById } from '../../../schemaTherapyData';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import type { ClientDetail } from '../clientSheetTypes';
import { snapshotToConceptFields } from '../../../../../shared/src/therapy/conceptSnapshotRestore';
import { ConceptUnreadableNote } from './ConceptUnreadableNote';
import { GlyphChevron } from '../../exercises/ExGlyphs';

// История версий концептуализации — содержимое раскрывашки «История версий» под вкладкой
// (ConceptFoldouts; заголовок с числом там) + «Восстановить»: паритет с мини-аппом
// (ConceptHistoryPanel). Восстановление — автосохранение с флагом restore (restoreConcept):
// текущая версия ложится в историю на сервере даже в окне склейки, поэтому откат
// обратим — об этом и текст подтверждения. Подтверждение — со своей
// записью истории (HistoryConfirmDialog): «Назад» закрывает его, а не карточку.
export function ConceptVersionHistory({ detail }: { detail: ClientDetail }) {
  const { concept, expandedSnapshot, setExpandedSnapshot, restoreConcept } = detail;
  // Индекс версии, ожидающей подтверждения (null — диалога нет).
  const [restoreIdx, setRestoreIdx] = useState<number | null>(null);
  if (!concept?.history || concept.history.length === 0) return null;
  const pending = restoreIdx !== null ? concept.history[restoreIdx] : undefined;

  return (
    <>
      <div className="u-col6">
        {concept.history.slice(0, 5).map((h, i: number) => {
          const vNum = concept.history.length - i;
          const isOpen = expandedSnapshot === i;
          const textFields: { label: string; val: string | null }[] = [
            { label: 'Ранний опыт', val: h.earlyExperience },
            { label: 'Неудовл. потребности', val: h.unmetNeeds },
            { label: 'Триггеры', val: h.triggers },
            { label: 'Копинг-стратегии', val: h.copingStyles },
            { label: 'Цели', val: h.goals },
            { label: 'Текущие проблемы', val: h.currentProblems },
            { label: 'Переходы режимов', val: h.modeTransitions ?? null },
          ].filter(f => f.val?.trim());
          return (
            <div key={i} style={{ borderRadius: 'var(--r-8)', border: '1px solid var(--line)', overflow: 'hidden' }}>
              <button
                onClick={() => setExpandedSnapshot(isOpen ? null : i)}
                style={{ width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', gap: 'var(--space-8)', padding: '9px 12px', background: isOpen ? 'var(--surface-2)' : 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-ghost)', flexShrink: 0 }} />
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-sub)', flex: 1 }}>Версия {vNum}</span>
                <span className="u-faint11">{fmtDate(momentDayKey(h.savedAt))}</span>
                <span className="tcp-ver-chev" aria-hidden="true"><GlyphChevron up={isOpen} /></span>
              </button>
              {isOpen && (
                <div style={{ padding: '12px 14px', borderTop: '1px solid var(--line)', background: 'var(--surface-2)' }}>
                  {/* Schema chips */}
                  {h.schemaIds.length > 0 && (
                    <div className="u-mb10">
                      <div className="ds-label u-mb6">Схемы</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                        {h.schemaIds.map((id: string) => {
                          const s = SCHEMA_DOMAINS.flatMap(d => d.schemas).find(x => x.id === id);
                          const domain = SCHEMA_DOMAINS.find(d => d.schemas.some(x => x.id === id));
                          return (
                            <span key={id} className="tag-mini">
                              <span className="swatch" style={{ background: domain?.color ?? 'var(--accent)' }} />
                              <GuideTerm kind="schema" id={id}>{s?.name ?? id}</GuideTerm>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {/* Mode chips */}
                  {h.modeIds.length > 0 && (
                    <div className="u-mb10">
                      <div className="ds-label u-mb6">Режимы</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                        {h.modeIds.map((id: string) => {
                          const m = getModeById(id);
                          const group = MODE_GROUPS.find(g => g.items.some(x => x.id === id));
                          return (
                            <span key={id} className="tag-mini">
                              <span className="swatch" style={{ background: group?.color ?? 'var(--c-plum)' }} />
                              <GuideTerm kind="mode" id={id}>{m?.name ?? id}</GuideTerm>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {/* Text fields */}
                  {textFields.length > 0 && (
                    <div className="u-col8">
                      {textFields.map(f => (
                        <div key={f.label}>
                          <div className="ds-label" style={{ marginBottom: 2 }}>{f.label}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{f.val}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {h.schemaIds.length === 0 && h.modeIds.length === 0 && textFields.length === 0 && (
                    <div className="u-faint12">Нет данных</div>
                  )}
                  {/* Снимок с нечитаемым полем не восстанавливается: пустое поле перезаписало бы живое. */}
                  {h.unreadable && h.unreadable.length > 0 ? (
                    <div className="u-mt12"><ConceptUnreadableNote fields={h.unreadable} what="Эта версия" /></div>
                  ) : (
                    <button type="button" className="ds-btn ds-btn--secondary ds-btn--sm u-mt12" onClick={() => setRestoreIdx(i)}>
                      Восстановить эту версию
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {restoreIdx !== null && pending && (
        <HistoryConfirmDialog
          title={`Восстановить версию ${concept.history.length - restoreIdx}?`}
          message="Текущие поля заменятся содержимым этой версии. То, что сейчас, останется в истории — к нему можно вернуться."
          confirmLabel="Восстановить"
          danger={false}
          onConfirm={() => restoreConcept(snapshotToConceptFields(pending), pending.savedAt)}
          onCancel={() => setRestoreIdx(null)}
        />
      )}
    </>
  );
}
