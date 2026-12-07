import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { GuideSection } from './GuideSection';
import { GuidePoints } from './GuidePoints';

/** «Когда не делать» у техники: перечисление противопоказаний — списком по фразе-условию; одна фраза — абзацем. */
export function GuideCautions({ title, text = '', address }: { title: string; text?: string; address?: string }) {
  const items = splitSentences(text.trim());
  if (items.length < 2) return <GuideSection title={title} text={text} address={address} />;
  return <GuideSection title={title} address={address}><GuidePoints items={items} /></GuideSection>;
}
