import { useState } from 'react';
import { api, reportClientError } from '../../api';
import { CaseSaveError } from '../caseFlow/CaseSaveError';
import { haptic } from '../../haptic';

/** Готовая фраза себе и кнопка «Сказать это себе». Фраза себе — тоже «ответ себе»:
 *  без неё у Критика и детской части шаги пути не закрывались. */
export function CriticPhrase({ modeId, title, phrase, onSaid }: { modeId: string; title: string; phrase: string; onSaid: () => void }) {
  const [said, setSaid] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const say = async () => {
    haptic.tap();
    setSaid('saving');
    try {
      await api.createSelfAnswer({ text: phrase.replace(/^«|»$/g, ''), modeId });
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
