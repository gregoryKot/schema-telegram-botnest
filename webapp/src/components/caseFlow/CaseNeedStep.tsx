import { CaseStepScreen } from './CaseStepScreen';
import { CaseFlowFoot } from './caseFlowUi';
import { TertiaryLink } from './caseLinks';
import { needDataStyle } from '../needDataColor';
import { useTr } from '../../utils/addressForm';
import { NEED_ORDER } from '../../../../shared/src/needs/types';
import { NEED_FEEL, NEED_NAMES } from '../../../../shared/src/needs/needNames';

/**
 * Шаг 4 из 4 — «Чего не хватило?»: одна из пяти потребностей (повторный тап снимает)
 * или «Не пойму — дальше». Без потребности запись уходит без actualNeed. Свободного текста нет.
 */
export function CaseNeedStep({ needId, fromTracker, onPick, onBack, onNext, onSkip, crisis, onHardNow }: {
  needId: string;
  /** Выбор пришёл из трекера (день, когда потребности не хватает не первый раз). */
  fromTracker?: boolean;
  onPick: (id: string) => void;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  crisis: boolean;
  onHardNow: () => void;
}) {
  const tr = useTr();
  return (
    <CaseStepScreen
      onBack={onBack} step={4} compact
      eyebrow="Что случилось · 4 из 4"
      title="Чего не хватило?"
      lede={fromTracker
        ? tr('Уже выбрано то, чего не хватало в трекере. Не подходит — выбери другое.', 'Уже выбрано то, чего не хватало в трекере. Не подходит — выберите другое.')
        : tr('Выбери одну: что в этот момент было нужно тебе больше всего.', 'Выберите одну: что в этот момент было нужно вам больше всего.')}
    >
      <div className="cq-needs" role="group" aria-label="Чего не хватило?">
        {NEED_ORDER.map((id) => (
          <button
            key={id} type="button" style={needDataStyle(id)}
            className={`cq-need${needId === id ? ' cq-need--on' : ''}`}
            aria-pressed={needId === id} onClick={() => onPick(id)}
            aria-label={NEED_NAMES[id]} aria-describedby={`cq-feel-${id}`}
          >
            <span className="cq-need-name">{NEED_NAMES[id]}</span>
            <span className="cq-need-feel" id={`cq-feel-${id}`}>{NEED_FEEL[id]}</span>
          </button>
        ))}
      </div>
      <CaseFlowFoot onStepBack={onBack} primaryLabel="Дальше" primaryDisabled={!needId} onPrimary={onNext} crisis={crisis} onHardNow={onHardNow}>
        <TertiaryLink label="Не пойму — дальше" onClick={onSkip} />
      </CaseFlowFoot>
    </CaseStepScreen>
  );
}
