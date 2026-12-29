import { FullSheet } from './FullSheet';
import { BrandMark } from './art/BrandMark';
import { WhyThree } from './why/WhyThree';
import { WhyLegend } from './why/WhyLegend';
import { SoloLimits } from './path/SoloLimits';
import { glue } from '../../../shared/src/utils/typo';
import { TherapyLine } from './therapy/TherapyLine';
import { useTherapyBridgeTexts } from './therapy/useTherapyBridgeTexts';
import { useTr } from '../utils/addressForm';
import '../styles/client-why.css';

// Открывается из «Ещё» и по «Зачем это?» на «Сегодня».
interface Props { onClose: () => void }

// «Зачем это всё» — «откуда это и зачем» на пути (frontend-visual.md): знак продукта, три листа оттенков и знаков
// квадратов главной, легенда сеткой; «Понятно, начнём» на телефоне прилипает к низу (М4), на компьютере — за листами.
export function WhySheet({ onClose }: Props) {
  const bridge = useTherapyBridgeTexts();
  const tr = useTr();
  return (
    <FullSheet label="Зачем это всё" onClose={onClose} className="cw-why">{(goBack) => (
      <div className="cw-inner">
        <header className="cw-why-head">
          <div className="ds-eyebrow">Зачем это всё</div>
          <span className="cw-why-mark" aria-hidden="true"><BrandMark size={64} /></span>
          <h1 className="ds-h1">Три вещи, которые здесь можно делать</h1>
          <p className="cw-lead">{glue('Всё строится на схема-терапии: у человека есть пять базовых потребностей — привязанность, '
            + 'автономия, выражение чувств, спонтанность, самоконтроль. Когда их долго не хватает, включаются старые паттерны. '
            + 'Приложение помогает это замечать.')}</p>
        </header>
        <p className="cw-tip">{glue(tr('Начни с трекера: минута в день. Остальное — когда понадобится.', 'Начните с трекера: минута в день. Остальное — когда понадобится.'))}</p>
        <WhyThree />
        <p className="cw-tip">{glue('Из трёх действий складывается «Моя карта»: через 3–5 дней проступают паттерны — какие потребности проседают и какие режимы включаются чаще.')}</p>
        <WhyLegend />
        <SoloLimits />
        <div className="cw-sticky"><button type="button" className="ds-btn ds-btn--lg" onClick={() => goBack()}>Понятно, начнём</button></div>
        <TherapyLine place="why" text={bridge.lineHome} className="cw-foot" block />
      </div>
    )}</FullSheet>
  );
}
