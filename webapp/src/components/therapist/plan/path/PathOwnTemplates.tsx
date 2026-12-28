import { useState } from 'react';
import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import { Skeleton } from '../../../Skeleton';
import { hitboxStyle } from '../../../../../../shared/src/utils/hitbox';
import { ownOptions } from './pathCreateOptions';
import { PathTemplateRadio } from './PathTemplateRadio';
import type { OwnTemplates } from './useOwnTemplates';

interface Props {
  own: OwnTemplates;
  picked: string;
  onPick: (id: string) => void;
  /** Шаблон удалён: выбор, указывавший на него, сбрасывается. */
  onDeleted: (id: number) => void;
}

const BIN = hitboxStyle(20, 20, 44);

/** Раздел «Мои шаблоны» листа «Собрать путь»: свои шаблоны радио-списком, удаление — через подтверждение. */
export function PathOwnTemplates({ own, picked, onPick, onDeleted }: Props) {
  const [asking, setAsking] = useState<number | null>(null);
  if (own.failed) return <div className="tb-error" role="alert">Свои шаблоны не загрузились</div>;
  if (own.list === undefined) {
    return <div className="ph-set ph-tpls" aria-busy="true"><Skeleton height={72} radius="var(--r-16)" /></div>;
  }
  if (!own.list.length) return <p className="ds-sub">Свои шаблоны появятся после «Сохранить как шаблон» на вкладке плана.</p>;
  const options = ownOptions(own.list);
  const askedName = own.list.find((t) => t.id === asking)?.name ?? '';
  return (
    <fieldset className="ph-set ph-tpls">
      <legend className="ds-label">Мои шаблоны</legend>
      {options.map((o, i) => {
        const id = own.list![i].id;
        return (
          <div key={o.id} className="ph-tpl-row">
            <PathTemplateRadio option={o} picked={picked} onPick={onPick} />
            <button type="button" aria-label={`Удалить шаблон «${o.name}»`} className="ph-tpl-del" style={BIN.outer} onClick={() => { own.clearError(); setAsking(id); }}>
              <span style={BIN.inner} aria-hidden="true">×</span>
            </button>
          </div>
        );
      })}
      {asking !== null && (
        <HistoryConfirmDialog
          title="Удалить шаблон?"
          message={`Шаблон «${askedName}» пропадёт. Уже собранные из него пути останутся как есть.`}
          confirmLabel="Удалить" busyLabel="Удаляю…" danger
          busy={own.busy} error={own.error}
          run={() => own.remove(asking).then((ok) => { if (ok) onDeleted(asking); return ok; })}
          onCancel={() => setAsking(null)}
        />
      )}
    </fieldset>
  );
}
