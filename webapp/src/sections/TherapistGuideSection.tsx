import { useEffect, useState } from 'react';
import { api } from '../api';
import { GuideReference } from './guide/GuideReference';
import { GuideNote } from './guide/GuideNote';
import { CABINET_GUIDE_OPEN_EVENT } from '../../../shared/src/share/analyticsCabinetGuide';
import { PageHeader } from '../components/PageHeader';
/**
 * «Справочник» в меню терапевта (#995, шаг 4, /cabinet/guide): те же разделы
 * режимов, схем и техник, что открываются из схемы случая клиента, только без
 * клиента (он выбирается тапом по имени в блоке «У клиентов» листа) — без «Дать заданием» и истории. Первой открыта
 * «Перед сессией»: плитки говорят сами, строки под заголовком нет ни на одной вкладке (шапка не прыгает). Тексты — отдельный чанк
 * (guideLoader): не доехал — «Повторить» монтирует список заново, и загрузка
 * начинается сначала. Событие открытия — cabinet_guide_open
 * (src/analytics/cabinet-events.constants.ts), без меты. Оговорка об источниках и куда писать об ошибке
 * (supportContact: в MAX — почта, иначе Telegram) — под списком (guide-reference.css).
 */
export function TherapistGuideSection() {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { api.trackEvent(CABINET_GUIDE_OPEN_EVENT); }, []);
  return (
    <div className="ds-page gr-page">
      <PageHeader eyebrow="Практика" title="Справочник" />
      <GuideNote />
      <GuideReference key={attempt} onRetry={() => setAttempt((a) => a + 1)} home />
    </div>
  );
}
