import type { PracticeNote } from '../../../../../shared/src/schemaTherapy/guide';
import { GuideSection } from './GuideSection';
import { GuideDivergences } from './GuideDivergences';
import { practiceNoteLook } from './guideLook';
import { GuidePoints, GuideVoice } from './GuidePoints';
import { GuidePage } from './GuideSheet';
import { articleAddress } from './marks/guideMarkModel';
import { pointAction, type PlanFn } from './guidePlanAction';

/**
 * Лист раздела «Для терапевта» «Справочника» (#995, шаг 4; живой язык 2026-11): каркас
 * GuidePage, общий с листами режима, схемы и техники, — в шапке «Для терапевта», герой с
 * сутью (`summary`) и знаком раздела на бумаге его группы (practiceNoteLook), «Что делать» пунктами, «Что
 * сказать клиенту», «Авторы расходятся», под «Подробнее» — пункты `more`, мелко источники. Раздел без знака — без картинки.
 */
export function PracticeNoteSheet({ note, onPlan, onClose }: { note: PracticeNote; onPlan?: PlanFn; onClose: () => void }) {
  const points = note.points.filter((p) => p.trim());
  const at = articleAddress('note', note.id);
  return (
    <GuidePage
      label="Для терапевта" title={note.title} lede={note.summary} onClose={onClose}
      look={practiceNoteLook(note)}
      more={note.more} sources={note.sources}
    >
      {points.length > 0 && (
        <GuideSection title="Что делать" address={at('points')}>
          <GuidePoints items={points} action={pointAction(onPlan, { kind: 'note', id: note.id }, 'points', note.group)} />
        </GuideSection>
      )}
      <GuideVoice lines={note.voice} address={at('voice')} /><GuideDivergences ids={note.divergenceIds} address={at('divergences')} />
    </GuidePage>
  );
}
