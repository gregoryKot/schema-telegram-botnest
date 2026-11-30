import type { PracticeNote } from '../../../../../shared/src/schemaTherapy/guide';
import { GuideSection } from './GuideSection';
import { practiceNoteLook } from './guideLook';
import { GuidePoints, GuideVoice } from './GuidePoints';
import { GuidePage } from './GuideSheet';
import { articleAddress } from './marks/guideMarkModel';
import { canPlan, pointLabel, seedFor, type PlanFromSheet } from './guidePlan';
import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { PlanButton } from './PlanButton';

/**
 * Лист раздела «Для терапевта» «Справочника» (#995, шаг 4; живой язык 2026-11): каркас
 * GuidePage, общий с листами режима, схемы и техники, — в шапке «Для терапевта», герой с
 * сутью (`summary`) и знаком раздела на бумаге его группы (practiceNoteLook), «Что делать» пунктами, «Что
 * сказать клиенту», под «Подробнее» — пункты `more`, мелко источники. Раздел без своего знака — без
 * картинки, а не с чужой.
 */
export function PracticeNoteSheet({ note, onPlan, onClose }: { note: PracticeNote; onPlan?: PlanFromSheet; onClose: () => void }) {
  const points = note.points.filter((p) => p.trim());
  const at = articleAddress('note', note.id);
  // «В план» у каждого пункта, рубрика — по тексту с выбором; группа «О себе» (therapist) — без кнопки (PRACTICE_GROUP_SKIP).
  const planPoint = onPlan && canPlan('note', 'points', note.group) ? (text: string) => (
    <PlanButton label={pointLabel(text)} field="points" onClick={() => onPlan(
      seedFor('note', 'points', splitSentences(text), { label: pointLabel(text), group: note.group }), { kind: 'note', id: note.id },
    )} />
  ) : undefined;
  return (
    <GuidePage
      label="Для терапевта" title={note.title} lede={note.summary} onClose={onClose}
      look={practiceNoteLook(note)}
      more={note.more} sources={note.sources}
    >
      {points.length > 0 && (
        <GuideSection title="Что делать" address={at('points')}>
          <GuidePoints items={points} action={planPoint} />
        </GuideSection>
      )}
      <GuideVoice lines={note.voice} address={at('voice')} />
    </GuidePage>
  );
}
