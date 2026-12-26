import { splitAdvice } from './guidePlanText';
import { GuideSection } from './GuideSection';
import { Cited } from './GuideText';
import { GuideRest } from './GuideRest';
import { splitShown } from './splitShown';

/** Сколько абзацев «Когда» видно сразу. */
export const WHEN_SHOWN = 2;

/** «Когда» у техники: первые абзацы на виду, остальные под «Ещё N» — «Кратко» помещается на экран. */
export function GuideWhen({ text = '', address }: { text?: string; address?: string }) {
  const [shown, rest] = splitShown(splitAdvice(text), WHEN_SHOWN);
  return (
    <GuideSection title="Когда" text={shown.join('\n')} address={address}>
      <GuideRest count={rest.length}><p className="gd-text"><Cited text={rest.join('\n')} /></p></GuideRest>
    </GuideSection>
  );
}
