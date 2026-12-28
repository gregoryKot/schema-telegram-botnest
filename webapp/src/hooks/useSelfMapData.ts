import { useCallback } from 'react';
import { api, reportClientError } from '../api';
import { useAsyncData } from './useAsyncData';
import { todayStr } from '../utils/format';
import {
  buildMapInput,
  buildNextStepInput,
} from '../../../shared/src/map/mapInputs';
import type { MapInput } from '../../../shared/src/map/mapVm';
import { buildMapFocus, type MapFocus } from '../../../shared/src/map/mapFocus';
import type { OriginsInput } from '../../../shared/src/map/mapOrigins';
import { MY_SCHEMA_IDS_KEY, cachedMyIds, trustedProfileLists } from '../utils/storageKeys';
import type { NextStepInput } from '../../../shared/src/case/caseNextStep';
import { detectCrisisAny } from '../utils/crisisMarkers';
import { collectWarmWords } from '../../../shared/src/warmWords/collectWarmWords';

interface SelfMapData {
  map: MapInput;
  next: NextStepInput;
  origins: OriginsInput;
  focus: MapFocus;
  /** Показанная фраза — ответ себе: его можно убрать прямо с карты. */
  lastAnswerId: number | null;
}

/**
 * Данные карты себя: разборы (записи дневника режимов) и карточки режимов.
 * Отдельного хранилища у разбора нет — он сохраняется обычной записью, и
 * карта строится из неё. Транспорт — webapp api.
 */
export function useSelfMapData(refreshKey = 0): {
  map: MapInput | null;
  next: NextStepInput | null;
  origins: OriginsInput | null;
  focus: MapFocus | null;
  lastAnswerId: number | null;
  failed: boolean;
  retry: () => Promise<void>;
} {
  const fetcher = useCallback(async (): Promise<SelfMapData> => {
    try {
      // Все записи режимов: `fromCase` появился в этапе 4 простого клиента, фильтрация — отдельное решение (docs/open/frontend-ux.md).
      const [cases, notes, profile, phrases, answers, journey] = await Promise.all([api.getModeDiary(), api.getModeNotes(), api.getProfile(), api.getPhraseChecks(), api.getSelfAnswers(), api.getJourney()]);
      const today = todayStr();
      const ysqDone = !!profile.ysq?.completedAt;
      // Свои слова — из всех мест: дневник и разбор, карточки режимов, «Разбор фразы».
      const warm = collectWarmWords(notes, cases, phrases, answers);
      const shown = warm.find((w) => !detectCrisisAny(w.text));
      const map = buildMapInput(cases, notes, ysqDone, warm.map((w) => w.text), today);
      return {
        map,
        focus: buildMapFocus(map, cases, journey.counts.selfAnswers),
        lastAnswerId: answers.find((a) => `answer-${a.id}` === shown?.key)?.id ?? null,
        next: buildNextStepInput(cases, notes, ysqDone, today),
        // Схемы — тот же источник, что у «Моих паттернов» (useSchemasData): тест + ручной выбор.
        origins: {
          ysqSchemaIds: Array.isArray(profile.ysq?.activeSchemaIds) ? profile.ysq.activeSchemaIds : [],
          manualSchemaIds: trustedProfileLists(profile).mySchemaIds ?? cachedMyIds(MY_SCHEMA_IDS_KEY),
          ysqDone,
        },
      };
    } catch (e) {
      reportClientError({ message: 'self map load failed', section: 'selfMap', error: e });
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }, [refreshKey]);
  const { data, failed, retry } = useAsyncData<SelfMapData | null>(fetcher, null);
  return { map: data?.map ?? null, next: data?.next ?? null, origins: data?.origins ?? null, focus: data?.focus ?? null, lastAnswerId: data?.lastAnswerId ?? null, failed, retry };
}
