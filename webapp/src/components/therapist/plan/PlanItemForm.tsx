import { useEffect, useRef, useState } from 'react';
import { LimitedTextarea } from '../../../../../shared/src/components/LimitedTextarea';
import { PLAN_ITEM_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { PlanRubricPick } from './PlanRubricPick';
import { cleanText } from './planModel';

interface Props {
  initial?: string;
  /** Выбор рубрики — только у нового пункта; у правки текста его нет. */
  rubric?: PlanRubric;
  onRubric?: (r: PlanRubric) => void;
  busy: boolean;
  /** true — сохранено, форма закрывается; false — остаётся с текстом (отказ виден строкой вкладки). */
  onSave: (text: string) => Promise<boolean>;
  onClose: () => void;
}

/** Поле пункта плана: новый пункт и правка текста. Пустой текст не сохраняется — кнопка закрыта. */
export function PlanItemForm({ initial = '', rubric, onRubric, busy, onSave, onClose }: Props) {
  const [text, setText] = useState(initial);
  const clean = cleanText(text);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { area.current?.focus(); }, []); // форма открыта кнопкой — курсор сразу в поле
  const save = () => { if (clean) void onSave(clean).then((ok) => { if (ok) onClose(); }); };
  return (
    <div className="pl-form">
      <LimitedTextarea
        max={PLAN_ITEM_TEXT_MAX} className="ds-textarea" rows={3} ref={area} value={text}
        aria-label="Текст пункта" placeholder="Что планируется делать" onChange={(e) => setText(e.target.value)}
      />
      {rubric && onRubric && <PlanRubricPick label="Рубрика" value={rubric} onChange={onRubric} />}
      <div className="tb-actions pl-form-acts">
        <button type="button" className="ds-btn ds-btn--sm" disabled={!clean || busy} aria-busy={busy || undefined} onClick={save}>Сохранить</button>
        <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={onClose}>Отмена</button>
      </div>
    </div>
  );
}
