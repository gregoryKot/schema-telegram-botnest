// Клавиатуры онбординга бота. Вынесены из telegram.service.ts: тот файл вдвое
// перерос лимит (правило №10 CLAUDE.md — раздутый файл дробится, а не пухнет
// дальше), а разметка кнопок ни от чего в сервисе не зависит.
import { Markup } from 'telegraf';
import { CABINET_URL, DONATE_URL } from './telegram.constants';

export function buildWelcomeKeyboard(): ReturnType<
  typeof Markup.inlineKeyboard
> {
  return Markup.inlineKeyboard([
    [Markup.button.webApp('🧠 Открыть «Всё по схеме»', CABINET_URL)],
    [Markup.button.callback('🎲 Мини-тесты на 2 минуты', 'qz:list')],
    [Markup.button.url('💛 Поддержать проект', DONATE_URL)],
  ]);
}

// Согласие на ПДн — отдельной кнопкой (ч. 1 ст. 9 152-ФЗ): 18+ и форма
// обращения спрашиваются следующим экраном.
export function buildConsentKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        '✅ Даю согласие на обработку персональных данных',
        'consent:accept',
      ),
    ],
  ]);
}

/** Шаг после согласия: accept:(ty|vy) ещё и подхватывает отложенный код пары. */
export function buildAddressKeyboard(action: 'accept' | 'addr' = 'addr') {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('Мне есть 18 — на «ты»', `${action}:ty`),
      Markup.button.callback('Мне есть 18 — на «вы»', `${action}:vy`),
    ],
  ]);
}
