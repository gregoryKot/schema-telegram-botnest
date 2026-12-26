import { useState } from 'react';
import { MMIcon } from '../modeMapIcons';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { ConceptModePicker } from '../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import { ConceptNeedField } from '../../../../shared/src/therapy/conceptGraph/ConceptNeedField';
import { useNeedData } from '../../../../shared/src/needs/needData';
import { getModeById, getSchemaById } from '../../../../shared/src/schemaTherapy/schemaTherapyData';
import { workFields } from '../../../../shared/src/therapy/sessionWork/fields';
import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { WORK_CUSTOM_NAME_MAX, WORK_IDS_MAX, WORK_VALUE_MAX, type SessionWorkItem } from '../../../../shared/src/therapy/sessionWork/types';
import type { NamedMode } from './useCustomModeNames';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { CustomModeChips, PickPanel, WithChip, type WithKind } from './SessionWorkWith';

interface Props {
  item: SessionWorkItem;
  onChange: (item: SessionWorkItem) => void;
  onRemove: () => void;
  /** Режимы и схемы клиента (концептуализация, тест) — в выборе стоят первыми, остальные под «Все». */
  clientModeIds: string[];
  clientSchemaIds: string[];
  /** Свои режимы терапевта: в выборе под «Все» отдельной группой. */
  customModes?: NamedMode[];
}

const toggled = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter(x => x !== id) : ids.length < WORK_IDS_MAX ? [...ids, id] : ids;

/** Один пункт «Что делали»: с чем работали (режимы, схемы, потребности) и поля вида; все необязательные. */
export function SessionWorkItemCard({ item, onChange, onRemove, clientModeIds, clientSchemaIds, customModes = [] }: Props) {
  const modeOf = (id: string) => getModeById(id) ?? customModes.find(m => m.id === id);
  const title = workTitle(item);
  const needData: Record<string, { name: string } | undefined> = useNeedData();
  const [open, setOpen] = useState<WithKind | null>(null); // открыт один выбор: форма не растёт
  const flip = (k: WithKind) => setOpen(open === k ? null : k);
  const toggle = (key: 'modeIds' | 'schemaIds', id: string) => onChange({ ...item, [key]: toggled(item[key], id) });
  // Выбранное остаётся на виду и в коротком списке: иначе его не снять, не открыв «Все».
  const only = (all: boolean, ids: string[], picked: string[]) => (all ? undefined : new Set([...ids, ...picked]));
  const nameOf = (ids: string[], find: (id: string) => { name: string } | undefined) => ids.flatMap(id => find(id)?.name ?? []);
  return (
    <div className="sw-item" role="group" aria-label={title}>
      <div className="sw-item-head">
        <span className="ds-h3">{item.kind === 'custom' ? 'Своё' : title}</span>
        <button type="button" aria-label={`Убрать пункт «${title}»`} className="ds-btn ds-btn--icon tb-del" onClick={onRemove}><MMIcon name="trash" size={16} /></button>
      </div>
      {item.kind === 'custom' && (
        <input
          className="ds-input" aria-label="Название" placeholder="Название" maxLength={WORK_CUSTOM_NAME_MAX}
          value={item.customName ?? ''} onChange={e => onChange({ ...item, customName: e.target.value })}
        />
      )}
      <ConceptPaperProvider>
        <div className="sw-with" role="group" aria-label="С чем работали">
          <div className="tsd-chips">
            <WithChip title="Режимы" names={nameOf(item.modeIds, modeOf)} open={open === 'modes'} onToggle={() => flip('modes')} />
            <WithChip title="Схемы" names={nameOf(item.schemaIds, getSchemaById)} open={open === 'schemas'} onToggle={() => flip('schemas')} />
            <WithChip title="Потребности" names={item.needIds.flatMap(id => needData[id]?.name ?? [])} open={open === 'needs'} onToggle={() => flip('needs')} />
          </div>
          {open === 'modes' && (
            <PickPanel key="modes" own={clientModeIds.length > 0}>
              {all => (
                <>
                  <ConceptModePicker activeModeIds={item.modeIds} onToggle={id => toggle('modeIds', id)} onlyIds={only(all, clientModeIds, item.modeIds)} />
                  <CustomModeChips modes={customModes.filter(m => all || item.modeIds.includes(m.id))} picked={item.modeIds} onToggle={id => toggle('modeIds', id)} />
                </>
              )}
            </PickPanel>
          )}
          {open === 'schemas' && (
            <PickPanel key="schemas" own={clientSchemaIds.length > 0}>
              {all => <ConceptSchemaPicker activeIds={item.schemaIds} onToggle={id => toggle('schemaIds', id)} onlyIds={only(all, clientSchemaIds, item.schemaIds)} />}
            </PickPanel>
          )}
          {open === 'needs' && <ConceptNeedField label="Потребности" needIds={item.needIds} onChange={needIds => onChange({ ...item, needIds })} />}
        </div>
      </ConceptPaperProvider>
      {(workFields(item.kind, item.refId) ?? []).map(([key, label]) => (
        <label key={key} className="sw-field">
          <span className="tb-meta">{label}</span>
          <LimitedTextarea
            max={WORK_VALUE_MAX} className="ds-textarea sw-field-area" rows={1} value={item.fields[key] ?? ''}
            onChange={e => onChange({ ...item, fields: { ...item.fields, [key]: e.target.value } })}
          />
        </label>
      ))}
    </div>
  );
}
