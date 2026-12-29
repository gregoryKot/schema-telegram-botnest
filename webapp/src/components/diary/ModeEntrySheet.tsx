import { useState, useEffect } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { MODE_GROUPS } from '../../schemaTherapyData';
import { saveDraft, loadDraft, clearDraft } from '../../utils/drafts';
import { MODE_GROUP_HUE } from '../../lib/tone';
import { haptic } from '../../haptic';
import { api } from '../../api';
import { ModeSelectScreen } from './ModeSelectScreen';
import { FocusTrap } from '../FocusTrap';
import { ModeEntryForm, type ModeFormFields } from './ModeEntryForm';
import { ModeEntryDone } from './ModeEntryDone';
import {
  MODE_ENTRY_SAVED_EVENT,
  MODE_CHAIN_FOLLOWUP_EVENT,
  modeEntrySavedMeta,
} from '../../../../shared/src/share/analytics';
import { type ModeEntrySaveData } from '../../../../shared/src/mode/modeDiarySteps';
interface Props {
  initialSituation?: string; // текст из «Дневника одной страницей»
  onClose: () => void;
  /** Закрытие с финального экрана — чтобы хозяин не показывал своё «Записано» следом. */
  afterDone?: () => void;
  onSave: (data: ModeEntrySaveData) => Promise<void>;
}

type DraftData = Record<
  'modeId' | keyof ModeFormFields | 'healthyResponse',
  string
>;

export function ModeEntrySheet({ initialSituation, onClose, onSave, afterDone }: Props) {
  const goBack = useHistorySheet(onClose);
  const existing = loadDraft<DraftData>('mode');
  const d = existing?.data;

  const [modeId, setModeId] = useState(d?.modeId ?? '');
  const [situation, setSituation] = useState(initialSituation || (d?.situation ?? ''));
  const [thoughts, setThoughts] = useState(d?.thoughts ?? '');
  const [feelings, setFeelings] = useState(d?.feelings ?? '');
  const [bodyFeelings, setBodyFeelings] = useState(d?.bodyFeelings ?? '');
  const [actions, setActions] = useState(d?.actions ?? '');
  const [actualNeed, setActualNeed] = useState(d?.actualNeed ?? '');
  const [childhoodMemories, setChildhoodMemories] = useState(
    d?.childhoodMemories ?? '',
  );
  const [healthyResponse, setHealthyResponse] = useState(
    d?.healthyResponse ?? '',
  );
  const [saving, setSaving] = useState(false);
  // Отказ раньше сообщался ТОЛЬКО вибрацией haptic.error(), а в браузере её
  // нет: человек считал запись сохранённой (тот же баг был в Gratitude).
  const [saveError, setSaveError] = useState(false);
  const [done, setDone] = useState(false);
  const [showPicker, setShowPicker] = useState(!d?.modeId);

  const pickMode = (id: string) => {
    haptic.select();
    setModeId(id);
    setShowPicker(false);
  };

  useEffect(() => { // без выбора режима и текста черновика нет
    const draft = { modeId, situation, thoughts, feelings, bodyFeelings, actions, actualNeed, childhoodMemories, healthyResponse };
    if (Object.values(draft).some((v) => v.trim())) saveDraft('mode', draft);
    else clearDraft('mode');
  }, [
    modeId,
    situation,
    thoughts,
    feelings,
    bodyFeelings,
    actions,
    actualNeed,
    childhoodMemories,
    healthyResponse,
  ]);

  const selectedMode = modeId
    ? MODE_GROUPS.flatMap((g) =>
        g.items.map((m) => ({ ...m, hue: MODE_GROUP_HUE[g.id], groupName: g.group })),
      ).find((m) => m.id === modeId)
    : null;

  const canSave = modeId.length > 0 && situation.trim().length > 0;

  const values: ModeFormFields = {
    situation,
    thoughts,
    feelings,
    bodyFeelings,
    actions,
    actualNeed,
    childhoodMemories,
  };
  const setters: Record<keyof ModeFormFields, (v: string) => void> = {
    situation: setSituation,
    thoughts: setThoughts,
    feelings: setFeelings,
    bodyFeelings: setBodyFeelings,
    actions: setActions,
    actualNeed: setActualNeed,
    childhoodMemories: setChildhoodMemories,
  };
  const setField = (k: keyof ModeFormFields, v: string) => setters[k](v);

  const handleSave = async () => {
    if (!canSave || saving) return;
    setSaveError(false);
    haptic.success();
    setSaving(true);
    try {
      await onSave({
        modeId,
        situation,
        thoughts: thoughts || undefined,
        feelings: feelings || undefined,
        bodyFeelings: bodyFeelings || undefined,
        actions: actions || undefined,
        actualNeed: actualNeed || undefined,
        childhoodMemories: childhoodMemories || undefined,
        healthyResponse: healthyResponse || undefined,
      });
      clearDraft('mode');
      const fields = [situation, thoughts, feelings, bodyFeelings, actions, actualNeed, childhoodMemories];
      api.trackEvent(MODE_ENTRY_SAVED_EVENT, modeEntrySavedMeta(fields, healthyResponse));
      setDone(true); // итог вместо молчаливого закрытия (не «всё исчезло»)
    } catch {
      haptic.error();
      setSaveError(true); // лист НЕ закрываем — иначе отказ неотличим от успеха
    } finally {
      setSaving(false);
    }
  };

  // Подсказка «разобрать связанный режим» (ModeChainSuggestion) на экране
  // «Запись сохранена»: ситуация — та же, поэтому ситуацию СОХРАНЯЕМ, а
  // остальные поля и ответ Здорового Взрослого очищаем и открываем форму
  // заново уже на новом режиме (modeId='' — обратно на ModeSelectScreen).
  // Событие шлём только при выборе конкретного кандидата — «Другой режим»
  // (to === null) не считается принятой подсказкой.
  const handleChainPick = (to: string | null) => {
    if (to != null) {
      api.trackEvent(MODE_CHAIN_FOLLOWUP_EVENT, { from: modeId, to });
    }
    setThoughts('');
    setFeelings('');
    setBodyFeelings('');
    setActions('');
    setActualNeed('');
    setChildhoodMemories('');
    setHealthyResponse('');
    setModeId(to ?? '');
    setDone(false);
  };

  // ── Итог: запись сохранена + карточка/шеринг ──
  if (done) {
    return (
      <FocusTrap label="Дневник режимов">
      <ModeEntryDone
        modeId={modeId}
        healthyResponse={healthyResponse}
        entry={{ ...values, healthyResponse }}
        goBack={goBack}
        afterDone={afterDone}
        onPickChain={handleChainPick}
      />
      </FocusTrap>
    );
  }

  // ── Step 1: picker (вынесено в ModeSelectScreen, правило №10) ──
  if (!modeId || showPicker) {
    return <FocusTrap label="Дневник режимов"><ModeSelectScreen modeId={modeId} onPick={pickMode} onBack={goBack} /></FocusTrap>;
  }

  // ── Step 2: form ──
  return (
    <FocusTrap label="Дневник режимов">
    <ModeEntryForm
      selectedMode={selectedMode ?? null}
      modeId={modeId}
      values={values}
      set={setField}
      healthyResponse={healthyResponse}
      setHealthyResponse={setHealthyResponse}
      saving={saving}
      saveError={saveError}
      canSave={canSave}
      onSave={handleSave}
      onBack={goBack}
      onChangeMode={() => setShowPicker(true)}
      onSwitchMode={setModeId}
    />
    </FocusTrap>
  );
}
