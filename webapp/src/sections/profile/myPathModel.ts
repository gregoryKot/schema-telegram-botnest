// Подписи листа «Путь терапии» клиента (MyPathSheet): что пройдено, что идёт, неделя пути.
import type { ClientPathView } from '../../../../shared/src/therapy/path/pathModel';

/** Ни одна фаза не идёт (между фазами или до старта) — статусов нет: клиенту не видно, что закончено. */
export function myPathStates(view: ClientPathView): (string | null)[] {
  return view.phases.map((_, i) => {
    if (view.current < 0) return null;
    if (i < view.current) return 'Пройден';
    return i === view.current ? 'Идёт сейчас' : 'Впереди';
  });
}

/** «Неделя 5 из 28»; срок неизвестен или вышел — «Неделя 30»; до старта — null. */
export function myPathWeek(view: ClientPathView): string | null {
  if (view.week == null) return null;
  return view.weeks != null && view.week <= view.weeks ? `Неделя ${view.week} из ${view.weeks}` : `Неделя ${view.week}`;
}
