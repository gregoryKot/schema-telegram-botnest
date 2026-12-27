import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import type { ModeNoteField } from '../../../../shared/src/notes/types';
import { useState } from 'react';
import { api } from '../../api';
import { ExScreen } from './ExScreen';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useTr } from '../../utils/addressForm';
import { ExHint, ExHintText } from './ExHint';
import { ModeGroupList } from '../diary/ModeGroupList';
import { buildModeIntroExplainer } from '../../../../shared/src/mode/modeFlowExplainers';
import { buildSchemaIntroExplainer } from '../../../../shared/src/schema/schemaFlowExplainers';
import { buildModeIntroQuestions } from '../../../../shared/src/mode/modeIntroQuestions';
import { getModeCard } from '../../../../shared/src/mode/modeCards';
import { MODE_CARD_SAVED_EVENT } from '../../../../shared/src/share/analytics';
import { exerciseCard } from '../../../../shared/src/exercises/exerciseCatalog';
import { SCHEMA_QUESTIONS } from './flashcardQuestions';
import { ModePortrait } from './ModePortrait';
import { PickGroups } from './PickGroups';
import { SavedNoteGate } from './SavedNoteGate';
import { CardQuestions } from './cardFlow/CardQuestions';
import { CardDone } from './cardFlow/CardDone';
import { CardHeroLinks, CardAside } from './cardFlow/CardHeroParts';
import { useCardFlow } from './cardFlow/useCardFlow';
import { findSchema, findMode, SCHEMA_PICK_GROUPS } from './cardFlow/cardEntities';
import { FocusTrap } from '../FocusTrap';

const MODE_TRAP_LABEL = 'Карточка режима';

// Карточки схемы и режима (редизайн 2026-11, docs/archive/APP_2026-11.md, b17): выбор — лист-герой упражнения
// (глина + Layers, небо + Cluster) и список по доменам или группам со знаком у подписи (PickGroups);
// вопросы — лист-герой домена или группы разворотом, со второго вопроса компактнее; «готово» — CardDone.
// Портрет режима показывается один раз на устройство — ключ в localStorage.
const portraitSeenKey = (modeId: string) => `mode_portrait_seen_${modeId}`;

type ExProps = { onBack: () => void; onComplete?: () => void; initialData?: Record<string, string> };

export function SchemaEx({ onBack, initialSchemaId, onComplete, initialData }: ExProps & { initialSchemaId?: string }) {
  const tr = useTr();
  const goBack = useHistorySheet(onBack);
  const [picked, setPicked] = useState(() => findSchema(initialSchemaId));
  const card = useCardFlow(initialData);

  if (!picked) {
    return (
      <FocusTrap label="Карточка схемы"><ExScreen onBack={goBack} sheets={[{ label: 'Бланк', request: { id: 'schema' } }]} caution cautionAt="head" look="schema_card" eyebrow={exerciseCard('schema').eyebrow} title="Карточка схемы"
        lede={tr('Выбери одну из схем. Семь вопросов, чтобы увидеть её во весь рост: триггеры, голос, истоки, реальность, поддержка.', 'Выберите одну из схем. Семь вопросов, чтобы увидеть её во весь рост: триггеры, голос, истоки, реальность, поддержка.')}
        aside={<ExHint label="Зачем это" title="Назвать – значит вернуть себе власть"><ExHintText>{tr('Схема работает в тени. Когда мы её называем – она становится паттерном, а не «правдой о тебе».', 'Схема работает в тени. Когда мы её называем – она становится паттерном, а не «правдой о вас».')}</ExHintText></ExHint>}
      >
        <PickGroups clamp groups={SCHEMA_PICK_GROUPS} onPick={id => { card.reset(); setPicked(findSchema(id)); }} />
      </ExScreen></FocusTrap>
    );
  }

  if (card.done && card.values) {
    return <FocusTrap label="Карточка схемы"><CardDone entity="schema_card" subject={picked} questions={SCHEMA_QUESTIONS} data={card.values} onClose={goBack} onEdit={card.edit} /></FocusTrap>;
  }
  const first = card.step === 0;
  return (
    <FocusTrap label="Карточка схемы"><ExScreen onBack={goBack} sheets={[{ label: 'Бланк', request: { id: 'schema', schemaId: picked.id } }]} caution={Boolean(initialSchemaId)} look={picked.look} spread compact={!first}
      eyebrow={picked.group} title={picked.name} lede={first ? picked.desc : undefined}
      heroFoot={<CardHeroLinks changeLabel="Сменить схему" onChange={() => setPicked(null)} />}
      aside={<CardAside explainer={first ? buildSchemaIntroExplainer(tr) : undefined} eyebrow="Совет" title="Без правильных ответов"
        text={tr('Пиши коротко, своими словами – даже одно предложение полезнее, чем идеальный абзац.', 'Пишите коротко, своими словами – даже одно предложение полезнее, чем идеальный абзац.')} />}
    >
      <SavedNoteGate kind="schema" id={picked.id} preset={card.values}>{initial => (
        <CardQuestions kind="schema" id={picked.id} initial={initial} questions={SCHEMA_QUESTIONS} hue={picked.look.hue} sign="layers" step={card.step} onStep={card.setStep} onSaved={card.saved}
          onSave={async (data, clearFields) => { await api.saveSchemaNote({ schemaId: picked.id, ...data, clearFields }); onComplete?.(); }}
          onDelete={() => api.deleteSchemaNote(picked.id)} onDeleted={() => { card.reset(); onComplete?.(); goBack(); }} />
      )}</SavedNoteGate>
    </ExScreen></FocusTrap>
  );
}

export function ModeEx({ onBack, initialModeId, onComplete, initialData }: ExProps & { initialModeId?: string }) {
  const tr = useTr();
  const goBack = useHistorySheet(onBack);
  const [picked, setPicked] = useState(() => findMode(initialModeId));
  const card = useCardFlow(initialData);
  // Портрет режима — один раз на устройство, дальше сразу вопросы карточки.
  const [showPortrait, setShowPortrait] = useState(() => !initialModeId || !readLocal(portraitSeenKey(initialModeId)));

  if (!picked) {
    return (
      <FocusTrap label={MODE_TRAP_LABEL}><ExScreen onBack={goBack} sheets={[{ label: 'Бланк', request: { id: 'mode' } }]} caution cautionAt="head" look="mode_card" eyebrow={exerciseCard('mode').eyebrow} title="Карточка режима"
        lede="Режим – это эмоциональное состояние, которое включается целиком. Описать его – значит научиться его узнавать в моменте."
        aside={<ExHint label="Совет" title={tr('Начни с того, что чаще включается', 'Начните с того, что чаще включается')}><ExHintText>Не обязательно работать с трудным режимом. Иногда полезнее описать Здорового Взрослого – чтобы было что искать в себе в трудный момент.</ExHintText></ExHint>}
      >
        <ModeGroupList modeId="" onPick={id => { card.reset(); setShowPortrait(!readLocal(portraitSeenKey(id))); setPicked(findMode(id)); }} />
      </ExScreen></FocusTrap>
    );
  }

  const modeCard = getModeCard(picked.id);
  const questions = buildModeIntroQuestions(modeCard);
  if (card.done && card.values) {
    return <FocusTrap label={MODE_TRAP_LABEL}><CardDone entity="mode_card" subject={picked} questions={questions} data={card.values} onClose={goBack} onEdit={card.edit} /></FocusTrap>;
  }
  const portrait = showPortrait && modeCard;
  // seen — честная подпись кнопки при ручном возврате («Про режим»).
  const seen = Boolean(modeCard) && Boolean(readLocal(portraitSeenKey(picked.id)));
  const first = card.step === 0;
  return (
    <FocusTrap label={MODE_TRAP_LABEL}><ExScreen onBack={goBack} sheets={[{ label: 'Бланк', request: { id: 'mode', modeId: picked.id } }]} caution={Boolean(initialModeId)} look={picked.look} spread compact={!portrait && !first}
      eyebrow={picked.group} title={picked.name} lede={portrait ? portrait.about : first ? picked.desc : undefined}
      heroFoot={<CardHeroLinks changeLabel="Сменить режим" onChange={() => setPicked(null)}
        about={!portrait && modeCard ? { sign: picked.look.sign, onClick: () => setShowPortrait(true) } : undefined} />}
      aside={!portrait && <CardAside explainer={first ? buildModeIntroExplainer(tr) : undefined} eyebrow="Подсказка"
        title={tr('Говори в настоящем', 'Говорите в настоящем')} text="«Когда я в этом режиме – я чувствую…» работает лучше, чем абстрактные описания." />}
    >
      {portrait
        ? <ModePortrait card={portrait} hue={picked.look.hue} sign={picked.look.sign} ctaLabel={seen ? 'Назад к вопросам →' : undefined}
            onStart={() => { writeLocal(portraitSeenKey(picked.id), '1'); setShowPortrait(false); }} />
        : <SavedNoteGate kind="mode" id={picked.id} preset={card.values}>{initial => (
            <CardQuestions kind="mode" id={picked.id} initial={initial} questions={questions} hue={picked.look.hue} sign="cluster" step={card.step} onStep={card.setStep} onSaved={card.saved}
              onDelete={() => api.deleteModeNote(picked.id)} onDeleted={() => { card.reset(); onComplete?.(); goBack(); }}
              onSave={async (data, clearFields) => {
                await api.saveModeNote({ modeId: picked.id, ...data, clearFields: clearFields as ModeNoteField[] });
                api.trackEvent(MODE_CARD_SAVED_EVENT, { modeId: picked.id, filledFields: Object.values(data).filter(v => v.trim()).length });
                onComplete?.();
              }} />
          )}</SavedNoteGate>}
    </ExScreen></FocusTrap>
  );
}
