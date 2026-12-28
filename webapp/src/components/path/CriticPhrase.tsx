import { useState } from 'react';
import { api, reportClientError } from '../../api';
import { CaseSaveError } from '../caseFlow/CaseSaveError';
import { haptic } from '../../haptic';
import { PUNITIVE_MODE_ID } from '../../../../shared/src/mode/modePlainWords';

/** Готовая фраза себе и кнопка «Сказать это себе». Фраза себе — тоже «ответ себе»:
 *  без неё шаги пути у человека с Критиком не закрывались. */
export function CriticPhrase({ title, phrase, onSaid }: { title: string; phrase: string; onSaid: () => void }) {
  const [said, setSaid] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const say = async () => {
    haptic.tap();
    setSaid('saving');
    try {
      await api.createSelfAnswer({ text: phrase.replace(/^«|»$/g, ''), modeId: PUNITIVE_MODE_ID });
      setSaid('saved');
      onSaid();
    } catch (error) {
      reportClientError({ message: 'critic phrase save failed', section: 'critic', error });
      setSaid('failed');
    }
  };
  return (
    <>
      <div className="pt-field">
        <h2 className="pt-field-title">{title}</h2>
        <p>{phrase}</p>
        {said === 'saved'
          ? <p role="status">Фраза сохранена на «Моей карте».</p>
          : <button type="button" className="ds-btn ds-btn--lg pt-main pt-on-field" disabled={said === 'saving'}
              onClick={() => { void say(); }}>Сказать это себе</button>}
      </div>
      {said === 'failed' && <CaseSaveError />}
    </>
  );
}
