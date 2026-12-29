// «Концептуализация по вопросам»: поля вкладки и недостающее из бланка супервизии по одному вопросу, затем PDF.
import { useState } from 'react';
import { useIsMobile } from '../../../useIsMobile';
import type { ClientDetail } from '../../clientSheetTypes';
import { conceptClientName } from '../../concept/conceptClientName';
import { FcFrame } from '../FcFrame';
import { FcScreenShell } from '../FcScreenShell';
import { newId } from '../fcLists';
import { fcSources } from '../fcSources';
import type { Doc, FcAbout } from '../fcTypes';
import { useConcernNames } from '../useConcernNames';
import { FormCaseView } from './FormCaseView';
import { FORM_CHAPTERS } from './formChapters';
import { caseQuestions } from './formQuestions';
import { workQuestions } from './formWorkQuestions';
import { useFormDoc } from './useFormDoc';

interface Props { detail: ClientDetail; client: NonNullable<ClientDetail['selectedClient']>; onClose: () => void }

function FormBody({ detail, doc, onChange, onGuide }: { detail: ClientDetail; doc: Doc; onChange: (next: Doc) => void; onGuide: (about: FcAbout) => void }) {
  const [draftId] = useState(newId);
  const concerns = useConcernNames(detail);
  const plan = detail.clientPlan.items;
  const questions = [...caseQuestions(fcSources(detail), doc, concerns), ...workQuestions(doc, draftId)];
  return (
    <FcFrame chapters={FORM_CHAPTERS} questions={questions} doc={doc} onChange={onChange} onGuide={onGuide}
      caseTitle="Концептуализация целиком" caseLabel="Целиком и PDF"
      renderCase={(nav) => <FormCaseView detail={detail} doc={doc} plan={plan} nav={nav} />} />
  );
}

export function FormScreen({ detail, client, onClose }: Props) {
  const form = useFormDoc(detail, client.urlCode);
  const name = conceptClientName(client);
  const short = useIsMobile();
  return (
    <FcScreenShell title={name ? `${name} · ${short ? 'по вопросам' : 'концептуализация по вопросам'}` : 'Концептуализация по вопросам'}
      client={client} full={form.full} saveState={form.saveState} onRetry={form.retry} onClose={onClose}>
      {(onGuide) => <FormBody detail={detail} doc={form.doc} onChange={form.change} onGuide={onGuide} />}
    </FcScreenShell>
  );
}
