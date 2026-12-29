// Лист «спасибо»: возврат с оплаты подписки (?sub=ok) и доната (?donation=ok). Это PaperOutcome со знаком
// листа на общей плитке исхода. Одно главное действие обязательно: без него экран — тупик. Тексты передаёт страница.
import type { ReactNode } from 'react';
import type { Look } from '../../../../shared/src/theme/entityLook';
import { PaperOutcome, type OutcomeAction } from './PaperOutcome';

/** Вид «спасибо»: лист растения на плитке исхода. */
const THANKS_LOOK: Look = { hue: 90, sign: 'leaf' };

export interface ThanksSheetProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** Главное действие — ссылка или кнопка: лист «спасибо» без него — тупик. */
  action: OutcomeAction;
  link?: OutcomeAction;
}

export function ThanksSheet({ eyebrow, title, lead, action, link }: ThanksSheetProps) {
  return (
    <PaperOutcome
      outcome={THANKS_LOOK}
      eyebrow={eyebrow} title={title} lead={lead} action={action} link={link}
    />
  );
}
