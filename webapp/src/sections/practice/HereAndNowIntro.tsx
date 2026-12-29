import { SelfHelpEntry } from './SelfHelpEntry';
import { glue } from '../../../../shared/src/utils/typo';
// Вводный текст блока «Здесь и сейчас» (онбординг: что это и зачем, до первого действия). На
// десктопе — заголовок (если не headless: на «Практиках» его несёт h1 шапки) и полный абзац; на телефоне (compact) заголовок несёт шапка страницы, абзац
// в две строки, под ним — тихая ссылка «Важное о самопомощи» (рамка метода рядом с практиками).
// Оба абзаца — через glue: «для / того момента» и «/ — на одну-три» не рвутся (ревью g4 r3).
export function HereAndNowIntro({ compact, headless = false }: { compact: boolean; headless?: boolean }) {
  if (compact) {
    return (
      <div className="cp-here-intro">
        <p className="ds-sub cp-here-lead">{glue('Три коротких практики самопомощи из КПТ и ДБТ — на одну-три минуты, для момента, когда накрыло.')}</p>
        <SelfHelpEntry />
      </div>
    );
  }
  return (
    <>
      {!headless && <div className="ds-head-row"><h3 className="ds-label">Здесь и сейчас</h3></div>}
      <p className="ds-sub cp-here-text">
        {glue('Три коротких практики самопомощи из КПТ и ДБТ — на одну-три минуты, для момента, когда накрыло.')}
      </p>
    </>
  );
}
