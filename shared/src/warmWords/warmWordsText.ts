// Подписи и тексты «Тёплых слов» — одни на всех экранах (правило №3): источник
// `phrase` без общей подписи вставал как «Режим · карточка режима».
import type { WarmWordsItem } from './collectWarmWords';
import { PUNITIVE_MODE_ID } from '../mode/modePlainWords';
import { CHILD_SELF_PHRASES } from '../path/childSupport';

type Tr = (ty: string, vy: string) => string;

/** Откуда слова — подпись рядом с датой. */
export const WARM_SOURCE_LABEL: Record<WarmWordsItem['source'], string> = {
  diary: 'дневник',
  card: 'карточка режима',
  phrase: 'разбор фразы',
  answer: 'ответ себе',
};

/** Заголовок строки: у переписанной фразы режима нет, режим вне реестра — «Режим». */
export function warmWordTitle(
  item: Pick<WarmWordsItem, 'source'> & { modeId?: string },
  modeName: string | undefined,
): string {
  if (item.source === 'phrase') return 'Переписанная фраза';
  // Ответ под именем Критика или детской части читался бы как их собственные слова.
  const { source, modeId = '' } = item;
  if (
    source === 'answer' &&
    (modeId === PUNITIVE_MODE_ID || modeId in CHILD_SELF_PHRASES)
  )
    return 'Ответ себе';
  return modeName ?? (item.source === 'answer' ? 'Ответ себе' : 'Режим');
}

export const buildWarmWordsTexts = (tr: Tr) => ({
  lede: tr(
    'Здесь — твои слова: ответы Здорового Взрослого и переписанные фразы из разбора. Перечитывай, когда трудно.',
    'Здесь — ваши слова: ответы Здорового Взрослого и переписанные фразы из разбора. Перечитывайте, когда трудно.',
  ),
  failed: tr(
    'Не удалось загрузить твои слова. Они на месте — проверь связь и открой ещё раз.',
    'Не удалось загрузить ваши слова. Они на месте — проверьте связь и откройте ещё раз.',
  ),
  empty: tr(
    'Здесь пока пусто. Слова появятся, когда сохранишь ответ Здорового Взрослого — в дневнике режимов или в карточке режима.',
    'Здесь пока пусто. Слова появятся, когда сохраните ответ Здорового Взрослого — в дневнике режимов или в карточке режима.',
  ),
  /** Действие пустого экрана: слова берутся из карточки режима — туда и ведёт. */
  openModeCard: 'Открыть карточку режима →',
});
