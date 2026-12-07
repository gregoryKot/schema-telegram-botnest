import { useId, useMemo, useState } from 'react';
import { api, reportClientError, type UserId } from '../../../../api';
import { LimitedInput } from '../../../../../../shared/src/components/LimitedTextarea';
import { OWN_TEMPLATE_NAME_MAX } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { defaultOwnTemplateName } from '../../../../../../shared/src/therapy/path/ownTemplateName';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { trackPathTemplateSaved } from '../../../../../../shared/src/share/pathAnalytics';
import { useTr } from '../../../../utils/addressForm';

interface Props {
  clientId: UserId;
  path: TherapyPath;
}

/** «Сохранить как шаблон»: структура пути (фазы, сроки, пункты плана) уходит в личные шаблоны терапевта, без данных клиента. */
export function PathSaveTemplate({ clientId, path }: Props) {
  const tr = useTr();
  const id = useId();
  const builtIn = useMemo(
    () => (path.templateId ? pathTemplate(tr, path.templateId)?.name : null),
    [path.templateId, tr],
  );
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const save = async () => {
    const clean = (name ?? '').trim();
    if (!clean || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.savePathAsTemplate(clientId, clean);
      trackPathTemplateSaved(api, path.phases.length);
      setName(null);
      setSaved(true);
    } catch (e) {
      reportClientError({ message: 'path template save failed', section: 'therapist.path', error: e });
      setError('Не удалось сохранить шаблон');
    } finally {
      setBusy(false);
    }
  };

  if (name === null) {
    return (
      <>
        <button
          type="button"
          className="ds-btn ds-btn--sm ds-btn--secondary"
          title="Структура пути без заметок и данных клиента"
          onClick={() => { setSaved(false); setError(''); setName(defaultOwnTemplateName(builtIn)); }}
        >
          Сохранить как шаблон
        </button>
        {saved && <span role="status" className="ph-saved">Шаблон сохранён</span>}
      </>
    );
  }
  return (
    <div className="ph-start">
      <div className="ph-date">
        <label className="ds-label" htmlFor={`${id}-name`}>Название шаблона</label>
        <LimitedInput id={`${id}-name`} max={OWN_TEMPLATE_NAME_MAX} className="ds-input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <button type="button" className="ds-btn ds-btn--sm ph-quiet" disabled={!name.trim() || busy} aria-busy={busy || undefined} onClick={() => void save()}>Сохранить</button>
      <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary ph-quiet" disabled={busy} onClick={() => setName(null)}>Отмена</button>
      {error && <span className="tb-error" role="alert">{error}</span>}
    </div>
  );
}
