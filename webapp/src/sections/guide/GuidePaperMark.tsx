import { SignArt } from '../../components/art/SignArt';
import type { ReferenceItem } from './guideReferenceModel';

/** Знак бумажной карточки «Справочника»: номер фазы над знаком листа. */
export function PaperMark({ step, sign }: Pick<ReferenceItem, 'step' | 'sign'>) {
  return (
    <span className="gr-mark">
      {step && <span className="gr-step">{step}</span>}
      {sign && <SignArt sign={sign} size="row" />}
    </span>
  );
}
