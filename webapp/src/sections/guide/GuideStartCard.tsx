import { api } from '../../api';
import { CABINET_GUIDE_START_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';

/** Первый заход в «Справочник»: откуда начать и зачем — одно действие, дальше раздел помнит место сам. */
export function GuideStartCard({ onStart }: { onStart: () => void }) {
  return (
    <section className="gr-start" aria-label="С чего начать">
      <h2 className="gr-start-title">С чего начать</h2>
      <p className="gr-start-text">«Путь терапии» идёт по фазам — от первой встречи до автономии клиента: что делать на каждой и какими техниками.</p>
      <button type="button" className="ds-btn ds-btn--primary" onClick={() => { api.trackEvent(CABINET_GUIDE_START_EVENT); onStart(); }}>Открыть путь терапии</button>
    </section>
  );
}
