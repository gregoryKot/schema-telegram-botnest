// «Полная концептуализация»: вопросы восьми глав в общем каркасе.
import { useState } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { buildQuestions, FC_SCREEN_CHAPTERS } from './fcChapters';
import { FcCaseView } from './FcCaseView';
import { FcFrame } from './FcFrame';
import { newId } from './fcLists';
import { fcSources } from './fcSources';
import { useConcernNames } from './useConcernNames';
import { useFcExtra } from './useFcExtra';
import { useModeCards } from './useModeCards';
import type { Doc, FcAbout } from './fcTypes';

interface Props {
  detail: ClientDetail;
  doc: Doc;
  onChange: (next: Doc) => void;
  onGuide: (about: FcAbout) => void;
}

export function FcBody({ detail, doc, onChange, onGuide }: Props) {
  const concerns = useConcernNames(detail);
  const cards = useModeCards();
  const extra = useFcExtra(detail.selectedClient?.urlCode);
  const [draft] = useState(() => ({ cycle: newId(), goal: newId() }));
  const questions = buildQuestions(fcSources(detail), doc, { concerns, cards, extra, draft });
  return (
    <FcFrame chapters={FC_SCREEN_CHAPTERS} questions={questions} doc={doc} onChange={onChange} onGuide={onGuide}
      caseTitle="Весь случай" caseLabel="Весь случай целиком"
      renderCase={(nav) => detail.selectedClient && <FcCaseView doc={doc} questions={questions} client={detail.selectedClient} {...nav} />} />
  );
}
