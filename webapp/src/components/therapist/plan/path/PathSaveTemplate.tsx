import { useId, useState } from 'react';
import type { UserId } from '../../../../api';
import { LimitedInput } from '../../../../../../shared/src/components/LimitedTextarea';
import { OWN_TEMPLATE_NAME_MAX } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { defaultOwnTemplateName } from '../../../../../../shared/src/therapy/path/ownTemplateName';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { useSaveTemplate } from './useSaveTemplate';
import { useTr } from '../../../../utils/addressForm';
import { useHistorySheet } from '../../../../hooks/useHistorySheet';
import { Dialog } from '../../../Dialog';
import '../../../../styles/therapist-path.css';

interface Props {
  clientId: UserId;
  path: TherapyPath;
  onClose: () => void;
}

/** «Сохранить как шаблон»: структура пути (фазы, сроки, пункты плана) уходит в личные шаблоны терапевта, без данных клиента. */
export function PathSaveTemplate({ clientId, path, onClose }: Props) {
  const tr = useTr();
  const id = useId();
  const [name, setName] = useState(() => defaultOwnTemplateName(path.templateId ? pathTemplate(tr, path.templateId)?.name : null));
  const { busy, error, saved, save } = useSaveTemplate(clientId, path.phases.length);
  const goBack = useHistorySheet(onClose);
  const close = () => goBack();

  const title = 'Сохранить как шаблон';
  return (
    <Dialog label={title} onClose={busy ? undefined : close} closeOnEscape>
      <h2 className="ds-h2 sk-dialog-title">{title}</h2>
      {saved ? (
        <>
          <p role="status" className="sk-dialog-text">Шаблон сохранён</p>
          <div className="sk-dialog-actions"><button type="button" className="ds-btn ds-btn--quiet" onClick={close}>Готово</button></div>
        </>
      ) : (
        <>
          <div className="ph-name">
            <label className="ds-label ph-label" htmlFor={`${id}-name`}>Название шаблона</label>
            <LimitedInput id={`${id}-name`} max={OWN_TEMPLATE_NAME_MAX} className="ds-input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {error && <div className="sk-error sk-dialog-error" role="alert">{error}</div>}
          <div className="sk-dialog-actions">
            <button type="button" className="ds-btn ds-btn--secondary" disabled={busy} onClick={close}>Отмена</button>
            <button type="button" className="ds-btn" disabled={!name.trim() || busy} aria-busy={busy || undefined} onClick={() => void save(name)}>Сохранить</button>
          </div>
        </>
      )}
    </Dialog>
  );
}
