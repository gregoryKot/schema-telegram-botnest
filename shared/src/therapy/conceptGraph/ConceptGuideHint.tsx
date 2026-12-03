import type { ReactNode } from 'react';
import type { ConceptTechniqueMark } from '../../apiTypes';
import type {
  ConceptGuideActions,
  GuideFrom,
  GuideHintView,
} from './conceptGuide';
import { guideNotes } from './guideHistory';
import { MethodHint } from './MethodHint';
import {
  HintBetweenSessions,
  HintTechniques,
} from './ConceptGuideHintSections';

/**
 * Плашка «Обычно в методе» для режима или схемы со своим разделом (#995):
 * цель, техники «На сессии», задания «Между сессиями». `from`
 * — чей раздел: колбэки получают его. В справочник ведёт ссылка редактора (onOpenRef). `take` — «Взять за основу» (её показывает ConceptStrategy, пока
 * поле пустое; у схемы своего поля нет). Без `actions` техники и задания —
 * только текст, без кнопок. История серым: «давали …» — по `actions.tasks`,
 * «делали …» — по `marks`, отметкам связи этого режима или схемы.
 */
export function ConceptGuideHint({
  view,
  from,
  actions,
  take,
  marks,
}: {
  view: GuideHintView;
  from: GuideFrom;
  actions?: ConceptGuideActions;
  take?: ReactNode;
  marks?: ConceptTechniqueMark[];
}) {
  const { guide, techniques } = view;
  const notes = guideNotes(from, actions?.tasks, marks);
  return (
    <MethodHint text={guide.goal} take={take}>
      <HintTechniques
        techniques={techniques}
        from={from}
        actions={actions}
        notes={notes}
      />
      <HintBetweenSessions
        items={guide.betweenSessions}
        from={from}
        actions={actions}
        notes={notes}
      />
    </MethodHint>
  );
}
