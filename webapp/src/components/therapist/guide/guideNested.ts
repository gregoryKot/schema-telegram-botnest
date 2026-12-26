import { createContext } from 'react';

/** Лист справочника открыт из другого листа: кнопка в шапке — «Назад» к нему, а не «Закрыть». */
export const GuideNestedContext = createContext(false);
