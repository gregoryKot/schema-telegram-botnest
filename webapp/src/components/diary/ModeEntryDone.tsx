import { ExBar } from '../exercises/ExBar';
import { GlyphCheck } from '../exercises/ExScreen';
import { DoneSheet } from '../paper/DoneSheet';
import { Sprout } from '../art/AppScenes';
import { getModeById } from '../../schemaTherapyData';
import { modeLookById } from './modeLookById';
import '../../styles/sheet-diary.css';
import { ModeEntryShare } from './ModeEntryShare';
import { ModeChainSuggestion } from './ModeChainSuggestion';
import type { ModeEntryFullSource } from '../../../../shared/src/share/cards/modeEntryFullCard';
import { sheetEnter } from '../../hooks/openSheets';
import { CriticDiaryDone } from './CriticDiaryDone';
import { useDiaryToMap } from './useDiaryToMap';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { PUNITIVE_MODE_ID } from '../../../../shared/src/mode/modePlainWords';

/**
 * Экран «Запись сохранена» дневника режимов: лист «готово» (DoneSheet) на бумаге группы режима —
 * знак режима с проросшим листом (Sprout, ENTITY_LOOK.diary_mode), «Готово» — главная кнопка
 * сразу под заголовком, под ней «Показать на карте» (карта себя в «Ещё»); ниже — подсказка разобрать связанный режим (ModeChainSuggestion) и тихая
 * строка шаринга. goBack — из useHistorySheet родителя (правило «Назад»/«Закрыть» — только goBack()).
 * Карающему Критику вместо итога — экран поддержки: без приглашений спорить с ним.
 */
export function ModeEntryDone({
  modeId,
  healthyResponse,
  entry,
  goBack,
  onPickChain,
  afterDone,
}: {
  modeId: string;
  healthyResponse: string;
  entry?: ModeEntryFullSource;
  goBack: (then?: () => void) => void;
  onPickChain: (toModeId: string | null) => void;
  /** «Готово»/«Закрыть» закрывают и то, откуда открыт дневник («Дневник одной страницей»). */
  afterDone?: () => void;
}) {
  const mode = getModeById(modeId);
  const look = modeLookById(modeId);
  const toMap = useDiaryToMap(goBack);
  const close = () => goBack(afterDone);
  if (modeId === PUNITIVE_MODE_ID) {
    // Правило №7: карточка помощи не пропадает вместе с формой записи.
    const crisis = detectCrisisAny(healthyResponse, ...Object.values(entry ?? {}));
    return <CriticDiaryDone goBack={goBack} afterDone={afterDone} crisis={crisis} />;
  }
  return (
    <div ref={sheetEnter} className="ex2-screen">
      <ExBar onBack={close} label="Закрыть" sticky />
      <div className="sd-done-page">
        <DoneSheet entity="diary_mode" hue={look.hue} scene={<Sprout sign={look.sign} hue={look.hue} />} titleAs="h1"
          label="Дневник режимов" title={<>Запись <span>сохранена</span></>}
          sub="Она в «Дневнике режимов» и в «Моём пути» — можно открыть и перечитать в любой момент."
          primary={{ label: <>Готово <GlyphCheck /></>, onClick: close }}
          secondary={{ label: 'Показать на карте', onClick: toMap }} />
        <ModeChainSuggestion modeId={modeId} onPick={onPickChain} />
        <div className="sd-done-share">
          <ModeEntryShare mode={mode} healthyResponse={healthyResponse} entry={entry} />
        </div>
      </div>
    </div>
  );
}
