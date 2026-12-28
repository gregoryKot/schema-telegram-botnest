import { useState } from 'react';
import { api } from '../../api';
import { ExScreen } from './ExScreen';
import { WarmWordNote } from './WarmWordNote';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { useTr } from '../../utils/addressForm';
import { pressable } from '../../utils/a11y';
import { Skeleton } from '../Skeleton';
import { PaperAlert } from '../paper/PaperAlert';
import { PaperEmpty } from '../art/PaperEmpty';
import { ChildCare } from '../art/GuideSignsModes';
import { useWarmWords } from '../../../../shared/src/warmWords/useWarmWords';
import { pluralEntries } from '../../../../shared/src/share/shareTexts';
import { buildWarmWordsTexts, warmWordTitle } from '../../../../shared/src/warmWords/warmWordsText';
import type { WarmWordsItem } from '../../../../shared/src/warmWords/collectWarmWords';
import { getModeById } from '../../schemaTherapyData';
import type { SheetOption } from '../../worksheets/taskSheets';
import { FocusTrap } from '../FocusTrap';

/** Слова уже есть — лист с ними; ещё нет или не загрузились — пустой бланк. */
const warmSheets = (items: WarmWordsItem[] | null): SheetOption[] => [{ label: 'Лист', request: {
  id: 'warm', answers: items?.length ? items.map((i) => ({ source: warmWordTitle(i, getModeById(i.modeId)?.name), text: i.text })) : undefined,
} }];

/** Силуэт записок, пока слова грузятся: те же колонки и разная высота, а не три одинаковые плашки. */
const SKELETON_HEIGHTS = [132, 104, 156];

// «Тёплые слова» — свои же ответы Здорового Взрослого из дневника режимов и
// карточек режимов и переписанные фразы, собранные в одном месте. Только
// чтение: кризисная детекция была на этапе записи (правило №7 CLAUDE.md).
// Вид: герой — лист соломы со знаком ChildCare (ENTITY_LOOK.warm_words), слова — записками тёплой бумаги
// (WarmWordNote); пусто — знак ChildCare, откуда появятся слова, и ссылка в карточку режима; сбой — PaperAlert.
export function WarmWordsEx({ onBack, onOpenModeCard, onRemoved }: {
  onBack: () => void; onOpenModeCard?: () => void; onRemoved?: (answerId: number) => void;
}) {
  const text = buildWarmWordsTexts(useTr());
  const goBack = useHistorySheet(onBack);
  const { items: loaded, failed } = useWarmWords(api);
  const [removed, setRemoved] = useState<string[]>([]);
  const items = loaded && loaded.filter((i) => !removed.includes(i.key));

  return (
    <FocusTrap label="Тёплые слова"><ExScreen
      onBack={goBack} sheets={warmSheets(items)} caution look="warm_words"
      eyebrow="Ресурс"
      title={<>Тёплые<br /><span className="it">слова</span></>}
      lede={text.lede}
    >
      {/* Одна колонка экрана во всех состояниях: пусто, загрузка, сбой и записки — та же ширина (ex-warm.css). */}
      <div className="ex2-warm">
        {items === null && !failed && (
          <div className="ex2-notes" aria-hidden>
            {SKELETON_HEIGHTS.map((h) => <Skeleton key={h} height={h} radius={16} />)}
          </div>
        )}

        {failed && <PaperAlert sign="child_care" title={text.failed} />}

        {!failed && items !== null && items.length === 0 && (
          <PaperEmpty art={ChildCare}>
            {text.empty}{onOpenModeCard && <> <span {...pressable(() => goBack(onOpenModeCard))} className="ds-link ds-link--inline">{text.openModeCard}</span></>}
          </PaperEmpty>
        )}

        {items !== null && items.length > 0 && (
          <>
            <div className="ex2-count">
              {items.length} {pluralEntries(items.length)}
            </div>
            <div className="ex2-notes">
              {items.map((item, i) => <WarmWordNote key={item.key} item={item} index={i} onRemoved={(id) => { setRemoved((r) => [...r, item.key]); onRemoved?.(id); }} />)}
            </div>
          </>
        )}
      </div>
    </ExScreen></FocusTrap>
  );
}
