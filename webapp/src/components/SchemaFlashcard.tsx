import { useState, useCallback, useRef } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import { api } from '../api';
import { useHistorySheet } from '../hooks/useHistorySheet';
import { useTr } from '../utils/addressForm';
import { FlashcardDoneScreen } from './flashcard/FlashcardDoneScreen';
import { FlashcardGrounding } from './flashcard/FlashcardGrounding';
import { FlashcardHistoryList, FlashcardView } from './flashcard/FlashcardHistory';
import { StepMode, StepResponse, StepNeed, StepAction } from './flashcard/FlashcardSteps';
import { flashcardSummary } from './flashcard/flashcardLook';
import '../styles/sheet-tasks.css';
import { buildModes, NEEDS, STEPS, loadLocal } from './schemaFlashcard/constants';
import type { FlashcardEntry, Step } from './schemaFlashcard/types';
import { writeFlashcardMirror } from './schemaFlashcard/mirror';
import { FocusTrap } from './FocusTrap';
import { formatMoment } from '../../../shared/src/utils/dateText';
interface Props { onClose: () => void; onOpenTracker?: () => void; onComplete?: () => void; }

export function SchemaFlashcard({ onClose, onOpenTracker, onComplete }: Props) {
  const tr = useTr();
  const MODES = buildModes(tr);
  const goBack = useHistorySheet(onClose);
  const [grounded,     setGrounded]     = useState(false);
  const [step,         setStep]         = useState<Step>('mode');
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [reflection,   setReflection]   = useState('');
  const [selectedNeed, setSelectedNeed] = useState<string | null>(null);
  const [action,       setAction]       = useState('');
  const [done,         setDone]         = useState(false);
  const [localCards]                    = useState<FlashcardEntry[]>(() => loadLocal());
  const [viewing,      setViewing]      = useState<FlashcardEntry | null>(null);
  const [syncFailed,   setSyncFailed]   = useState(false);
  const [showHistory,  setShowHistory]  = useState(false);
  const savedHere = useRef(false); // ответ сервера мог уйти до локального сохранения

  const fetchCards = useCallback(() => api.getFlashcards().then(rows => {
    const fromServer = rows.map(r => ({
      id: r.id,
      date: formatMoment(new Date(r.createdAt), { day: 'numeric', month: 'short' }),
      mode: r.modeId, reflection: r.reflection ?? '', needId: r.needId, action: r.action ?? '',
    }));
    if (!savedHere.current) writeFlashcardMirror(fromServer.slice(0, 20));
    return fromServer;
  }).catch((e: unknown) => { console.error('getFlashcards failed', e); throw e; }), []); // деградация до локальных карточек
  const { data: allCards, setData: setAllCards } = useAsyncData<FlashcardEntry[]>(fetchCards, localCards);

  const stepIndex = STEPS.indexOf(step);
  const modeData  = MODES.find(m => m.id === selectedMode);

  function save() {
    const entry: FlashcardEntry = {
      id: Date.now().toString(),
      date: formatMoment(new Date(), { day: 'numeric', month: 'short' }),
      mode: selectedMode!, reflection, needId: selectedNeed!, action,
    };
    const cards = [entry, ...loadLocal()].slice(0, 20);
    savedHere.current = true;
    writeFlashcardMirror(cards);
    setAllCards(cards);
    // Карточка уже в localStorage; серверная копия — для других устройств и
    // терапевта. Её потерю раньше глушили молча — теперь экран честен.
    setSyncFailed(false);
    api.createFlashcard({ modeId: selectedMode!, needId: selectedNeed!, reflection: reflection || undefined, action: action || undefined }).catch(() => setSyncFailed(true));
    setDone(true);
    onComplete?.();
  }

  function handleNew() {
    setStep('mode'); setSelectedMode(null); setReflection('');
    setSelectedNeed(null); setAction(''); setDone(false); setGrounded(false);
  }

  if (viewing) {
    return <FocusTrap label="Карточка схемы"><FlashcardView card={viewing} modes={MODES} needs={NEEDS} onBack={() => setViewing(null)} /></FocusTrap>;
  }

  if (showHistory) {
    return <FocusTrap label="Карточка схемы"><FlashcardHistoryList cards={allCards} modes={MODES} needs={NEEDS} onBack={() => setShowHistory(false)} onOpen={setViewing} /></FocusTrap>;
  }

  // Done state — экран вынесен (правило №10, файл сверх потолка).
  if (done) {
    return (
      <FocusTrap label="Карточка схемы"><FlashcardDoneScreen
        parts={flashcardSummary({ mode: selectedMode ?? '', needId: selectedNeed ?? '' }, MODES, NEEDS)}
        action={action}
        syncFailed={syncFailed}
        onOpenTracker={onOpenTracker}
        goBack={goBack}
        handleNew={handleNew}
        tr={tr}
      /></FocusTrap>
    );
  }

  // Grounding screen (first step – breathing exercise)
  if (!grounded) {
    return (
      <FocusTrap label="Карточка схемы"><FlashcardGrounding tr={tr} historyCount={allCards.length}
        onContinue={() => setGrounded(true)} onHistory={() => setShowHistory(true)} onClose={goBack} /></FocusTrap>
    );
  }

  const common = { stepIndex, total: STEPS.length };

  if (step === 'mode') {
    return (
      <FocusTrap label="Карточка схемы"><StepMode {...common} onBack={goBack} backLabel="Закрыть" modes={MODES}
        hasHistory={allCards.length > 0} onHistory={() => setShowHistory(true)}
        onPick={id => { setSelectedMode(id); setStep('response'); }} /></FocusTrap>
    );
  }

  if (step === 'response') {
    return (
      <FocusTrap label="Карточка схемы"><StepResponse {...common} onBack={() => setStep('mode')} backLabel="Назад" tr={tr}
        response={modeData?.response} reflection={reflection} setReflection={setReflection}
        onNext={() => setStep('need')} /></FocusTrap>
    );
  }

  if (step === 'need') {
    return (
      <FocusTrap label="Карточка схемы"><StepNeed {...common} onBack={() => setStep('response')} backLabel="Назад" needs={NEEDS}
        selected={selectedNeed} onPick={id => { setSelectedNeed(id); setStep('action'); }} /></FocusTrap>
    );
  }

  return (
    <FocusTrap label="Карточка схемы"><StepAction {...common} onBack={() => setStep('need')} backLabel="Назад" tr={tr}
      need={NEEDS.find(n => n.id === selectedNeed)} action={action} setAction={setAction} onSave={save} /></FocusTrap>
  );
}
