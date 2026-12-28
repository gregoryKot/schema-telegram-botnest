// Загрузка «Тёплых слов» — общая для webapp/miniapp (правило №3): оба
// источника (карточки режимов + дневник режимов) грузятся параллельно,
// собираются в единый список и трекается открытие с капом счётчика.
// DI-стиль по образцу shared/src/journey/useJourney.ts — фронтенд передаёт
// свои api-функции параметрами, хук не знает про конкретный api-клиент.
import { useEffect, useState } from 'react';
import {
  collectWarmWords,
  supportiveWords,
  type WarmWordsItem,
} from './collectWarmWords';
import type {
  WarmWordsAnswerSource,
  WarmWordsModeEntrySource,
  WarmWordsModeNoteSource,
  WarmWordsPhraseCheckSource,
} from './collectWarmWords';
import { WARM_WORDS_OPEN_EVENT } from '../share/analytics';

export interface WarmWordsDeps {
  getModeNotes(): Promise<WarmWordsModeNoteSource[]>;
  getModeDiary(): Promise<WarmWordsModeEntrySource[]>;
  /** Разборы фразы: в коллекцию идут только помеченные inWarmWords. */
  getPhraseChecks(): Promise<WarmWordsPhraseCheckSource[]>;
  getSelfAnswers(): Promise<WarmWordsAnswerSource[]>;
  trackEvent(name: string, meta?: Record<string, unknown>): void;
}

export interface WarmWordsState {
  /** null — ещё грузим (экран показывает скелетон). */
  items: WarmWordsItem[] | null;
  /** Запрос упал. Без этого флага пустой список читается как «слов нет»,
   *  хотя человек их писал — та же ложь, что «✓ Сохранено» на упавшем
   *  запросе, только наоборот. */
  failed: boolean;
}

/** Грузит и собирает «тёплые слова», трекает открытие один раз. */
export function useWarmWords(deps: WarmWordsDeps): WarmWordsState {
  const [items, setItems] = useState<WarmWordsItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      deps.getModeNotes(),
      deps.getModeDiary(),
      deps.getPhraseChecks(),
      deps.getSelfAnswers(),
    ])
      .then(([notes, entries, phrases, answers]) => {
        if (ignore) return;
        const collected = supportiveWords(
          collectWarmWords(notes, entries, phrases, answers),
        );
        setItems(collected);
        deps.trackEvent(WARM_WORDS_OPEN_EVENT, {
          count: Math.min(collected.length, 1000),
        });
      })
      .catch((e) => {
        if (ignore) return;
        console.error('useWarmWords load failed', e);
        setFailed(true);
        setItems([]);
      });
    return () => {
      ignore = true;
    };
  }, []);

  return { items, failed };
}
