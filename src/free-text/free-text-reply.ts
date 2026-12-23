// Ответ на свободный текст боту (правило №7) — общий для Telegram
// (src/telegram/telegram.free-text.ts) и MAX (src/max/max-inbound.service.ts).
// Кризисная фраза → карточка с телефонами доверия, остальное → указатель на
// приложение. Текст нигде не пишем: ни в лог, ни в аналитику.
import {
  CRISIS_HOTLINES,
  detectCrisis,
} from '../telegram/crisis-mirror/crisisMarkers';
import { t, AddressForm } from '../notification/address-form';

/** Указатель не чаще раза в это окно на человека; карточка — всегда. */
export const POINTER_WINDOW_MS = 10 * 60_000;
const SWEEP_EVERY_MS = 30 * 60_000;

export function crisisCardText(form: AddressForm): string {
  const [adult, child] = CRISIS_HOTLINES;
  return (
    t(
      form,
      'Тебе сейчас тяжело, и это важно. Позвонить можно прямо сейчас: бесплатно, круглосуточно, анонимно.',
      'Вам сейчас тяжело, и это важно. Позвонить можно прямо сейчас: бесплатно, круглосуточно, анонимно.',
    ) + `\n\n📞 ${adult.display}\n📞 ${child.display} (${child.audienceNote})`
  );
}

/** Окно указателя: кому и когда бот уже показал дорогу в приложение. */
export class PointerWindow<Id> {
  private readonly shownAt = new Map<Id, number>();

  constructor() {
    setInterval(() => this.sweep(Date.now()), SWEEP_EVERY_MS).unref();
  }

  /** Пора ли показать; `true` сразу занимает окно. */
  claim(id: Id, now: number): boolean {
    const last = this.shownAt.get(id);
    if (last !== undefined && now - last < POINTER_WINDOW_MS) return false;
    this.shownAt.set(id, now);
    return true;
  }

  /** Забыть закончившиеся окна. */
  sweep(now: number): void {
    for (const [id, at] of this.shownAt)
      if (now - at >= POINTER_WINDOW_MS) this.shownAt.delete(id);
  }

  get size(): number {
    return this.shownAt.size;
  }
}

export interface FreeTextChannel<Id> {
  form: (id: Id) => Promise<AddressForm>;
  /** `false` — человеку не дошло: показ не считаем. */
  sendCrisisCard: (text: string) => Promise<boolean>;
  sendPointer: () => Promise<unknown>;
  /** Событие срабатывания карточки; без текста сообщения. */
  trackCrisis: (id: Id) => Promise<void>;
  pointers: PointerWindow<Id>;
}

export async function replyToFreeText<Id>(
  channel: FreeTextChannel<Id>,
  id: Id,
  text: string,
): Promise<void> {
  if (detectCrisis(text)) {
    // Сбой поиска формы не должен отнять карточку у человека в кризисе.
    const form = await channel.form(id).catch((): AddressForm => 'ty');
    if (await channel.sendCrisisCard(crisisCardText(form)))
      await channel.trackCrisis(id);
    return;
  }
  if (channel.pointers.claim(id, Date.now())) await channel.sendPointer();
}
