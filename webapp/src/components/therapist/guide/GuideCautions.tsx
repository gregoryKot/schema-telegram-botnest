import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { GuideSection } from './GuideSection';
import { GuidePoints } from './GuidePoints';
import { GuideRest } from './GuideRest';
import { splitShown } from './splitShown';

/** Сколько предостережений видно сразу: первые в данных — главные. */
export const CAUTIONS_SHOWN = 3;

/** «Когда не делать» у техники: первые предостережения списком, остальные под «Ещё N»; одна фраза — абзацем. */
export function GuideCautions({ title, text = '', address }: { title: string; text?: string; address?: string }) {
  const items = splitSentences(text.trim());
  if (items.length < 2) return <GuideSection title={title} text={text} address={address} />;
  const [shown, rest] = splitShown(items, CAUTIONS_SHOWN);
  return (
    <GuideSection title={title} address={address}>
      <GuidePoints items={shown} />
      <GuideRest count={rest.length}><GuidePoints items={rest} /></GuideRest>
    </GuideSection>
  );
}
