import { useState } from 'react';
import { CaseSupportBlock } from './CaseSupportFoot';
import { CaseSummaryAside } from './CaseSummaryAside';
import { CaseNeedBridge } from './CaseNeedBridge';
import { CaseSaveError } from './CaseSaveError';
import { PathHeader } from '../path/PathHeader';
import { NeedPersonLink } from '../path/NeedPersonLink';
import { usePathStep } from '../path/usePathStep';
import { QuickPracticeSheet } from '../practice/QuickPracticeSheet';
import { GlyphChevron } from '../exercises/ExGlyphs';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import type { QuickResultView } from '../../../../shared/src/case/quick/caseQuick';
import { PUNITIVE_MODE_ID, buildPunitiveSupport, modePlainPart } from '../../../../shared/src/mode/modePlainWords';
import { NEED_NAMES_GEN } from '../../../../shared/src/needs/needNames';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { trackDoneNextStep } from '../../sections/today/trackHomeTile';
import { sheetEnter } from '../../hooks/openSheets';
import { haptic } from '../../haptic';
import '../../styles/case-quick.css';

const MORE = { root: 'cq-res-more', btn: 'cq-res-more-btn', label: '', chev: 'cq-res-more-chev', body: 'cq-res-more-body' };

/**
 * Итог разбора на пути: сначала часть простыми словами, имя режима второй строкой; «Показать на карте»
 * — это и согласие с режимом (запись сохраняется). Описание режима, остальные ответы и мост в трекер —
 * под «Подробнее»; Карающему Критику не отвечают — готовая фраза говорится себе.
 */
export function CaseResultStep({ view, needId, impulseIds, saving, failed, onBack, onShowMap, onDoubt, onOpenTracker, crisis, onHardNow }: {
  view: QuickResultView;
  needId: string;
  impulseIds: string[];
  saving: boolean;
  failed: boolean;
  onBack: () => void;
  onShowMap: () => void;
  onDoubt: () => void;
  onOpenTracker?: (needId: string) => void;
  crisis: boolean;
  onHardNow: () => void;
}) {
  const tr = useTr();
  const { step } = usePathStep();
  const [breathing, setBreathing] = useState(false);
  const scene = view.rows.find((r) => r.label === 'Момент')?.text;
  const lacked = NEED_NAMES_GEN[needId];
  const punitive = view.modeId === PUNITIVE_MODE_ID ? buildPunitiveSupport(tr) : null;
  const breathe = () => {
    haptic.tap();
    trackDoneNextStep({ from: 'case_result', to: 'practice' });
    setBreathing(true);
  };

  return (
    <div ref={sheetEnter} className="ex2-screen">
      <div className="pt-page">
        <PathHeader onBack={onBack} step={step} />
        <CaseSupportBlock crisis={crisis} onHardNow={onHardNow} opener={false} />
        <div className="pt-field">
          <p>Похоже, включилась</p>
          <h1 className="cq-res-part">{glue(modePlainPart(view.modeId, impulseIds) || view.name)}</h1>
          <p className="cq-res-name">в схема-терапии: {view.name}</p>
        </div>
        <p className="cq-res-about">
          Такие части называют <b>режимами</b>. {tr('Это часть, а не ты целиком.', 'Это часть, а не вы целиком.')}
          {punitive && ` ${punitive.note}`}
        </p>
        {punitive && (
          <div className="cq-res-self">
            <h2>{punitive.title}</h2>
            <p>{punitive.phrase}</p>
          </div>
        )}
        <dl className="cq-res-list">
          {scene && <div><dt>Что было</dt><dd className="cq-res-scene">{scene}</dd></div>}
          {lacked && <div><dt>Чего не хватило</dt><dd>{lacked[0].toUpperCase() + lacked.slice(1)}</dd></div>}
        </dl>
        <Disclosure title="Подробнее об этой части" classes={MORE} chev={<GlyphChevron />} keepMounted>
          {view.desc && <p>{glue(view.desc)}</p>}
          {view.need && <p>{glue(`Что здесь нужно: ${view.need}`)}</p>}
          <CaseSummaryAside rows={view.rows} signs={false} />
          <CaseNeedBridge needId={needId} onOpenTracker={onOpenTracker} note="Разбор при этом сохранится." />
        </Disclosure>
        {failed && <CaseSaveError />}
        <div className="pt-end">
          <p className="cq-res-note">{glue('Разбор сохранится, и эта часть появится на карте.')}</p>
          <button type="button" className="ds-btn ds-btn--lg pt-main" disabled={saving} onClick={() => { haptic.tap(); onShowMap(); }}>
            {saving ? 'Сохраняю…' : 'Показать на карте'}
          </button>
          <NeedPersonLink />
          <div className="pt-tail cq-res-tail">
            <button type="button" className="pt-tail-btn" onClick={() => { haptic.tap(); onDoubt(); }}>{glue('Не похоже — выбрать другое')}</button>
            <button type="button" className="pt-tail-btn" onClick={breathe}>{glue('Сейчас тяжело — подышать')}</button>
          </div>
        </div>
      </div>
      {breathing && <QuickPracticeSheet id="breathing" caution={false} onClose={() => setBreathing(false)} />}
    </div>
  );
}
