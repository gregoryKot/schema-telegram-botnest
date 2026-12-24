// Явный cleanup(): `test.globals` выключен, авто-очистки нет, и таймер живого компонента падает после jsdom.
// Файл свой в каждом пакете (cleanup чистит только свой экземпляр RTL); три копии держит пин-тест рядом.
import { afterAll, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { settleUnmountTimers } from './settleUnmountTimers';

afterEach(() => {
  cleanup();
});

// Последний тест файла: снос jsdom идёт сразу за хуками, а отложенный таймер unmount (@tiptap/react) срабатывал
// уже без window. Граница — в шапке settleUnmountTimers.ts.
afterAll(() => settleUnmountTimers());
