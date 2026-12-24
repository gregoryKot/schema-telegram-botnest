// Явный cleanup(): `test.globals` выключен, авто-очистки нет, и таймер живого компонента падает после jsdom.
// Файл свой в каждом пакете (cleanup чистит только свой экземпляр RTL); три копии держит пин-тест рядом.
import { afterAll, afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import { settleUnmountTimers } from '../../../shared/src/test-support/settleUnmountTimers';

// Бюджет findBy*/waitFor — на холодный `import()` ленивого чанка: дефолтные
// 1000 мс он под нагрузкой превышает (`TrackerOverlay` 2,1 с при load average
// 55–77 на 8 ядрах; тёплый — 1 мс), и тест краснел при живом экране. Сломанный
// экран не появится и за 5 с — упадёт той же ошибкой. 5000 — вдвое ниже
// `testTimeout` (vite.config.ts): findBy успевает дать свою ошибку с DOM.
export const ASYNC_UTIL_TIMEOUT_MS = 5000;
configure({ asyncUtilTimeout: ASYNC_UTIL_TIMEOUT_MS });

afterEach(() => {
  cleanup();
});

// Последний тест файла: снос jsdom идёт сразу за хуками, а отложенный таймер unmount (@tiptap/react) срабатывал
// уже без window. Граница — в шапке settleUnmountTimers.ts.
afterAll(() => settleUnmountTimers());
