import { rescriptVoice } from './arntzBpdImageryMore';
import * as camb from './imageryRescriptingCambridgeB';
import type { Tr } from '../types';

export const imageryVoice = (tr: Tr): string[] =>
  rescriptVoice(tr, camb.imageryRescriptingVoice(tr));

/** Дополнение к imagery_rescripting по гл. 8 Арнца и ван Гендерен о ПРЛ: вынесено, чтобы imageryArntz.ts не рос. */
export const imageryTraumaBpd: string[] = [
  ...camb.imageryRescriptingCambridgeMore,
  'Почему к травме идут с уже знакомым методом [Арнтц ПРЛ, гл. 8]. Рескриптинг применяют раньше — когда ищут истоки режимов и на фазе изменения схем, так что к работе с травмой метод уже опробован.',
  'Клиенту, который не хочет ворошить прошлое, объясняют [Арнтц ПРЛ, гл. 8]: постоянные напоминания о травме сами усиливают схемы, а её последствия — кошмары, плохая концентрация — не уйдут, пока травму не переработали.',
];
