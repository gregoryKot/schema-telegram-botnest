// Строки плана на трудный день из карты: кто обычно выходит и чего не хватает.
import type { MapFocus } from '../map/mapFocus';
import { modeClinicalName } from '../mode/modeDisplayName';
import { MODE_PLAIN_WORDS, MODE_SHORT_NAMES } from '../mode/modePlainWords';
import { NEED_NAMES_GEN } from '../needs/needNames';

/** «Самоутешитель: отвлекает от чувств»; null — на карте пока никого. */
export function planWho(forward: MapFocus['forward']): string | null {
  if (!forward) return null;
  const { modeId, name } = forward;
  // Своё имя части, данное человеком, не сокращаем.
  const short = name === modeClinicalName(modeId) && MODE_SHORT_NAMES[modeId];
  const words = MODE_PLAIN_WORDS[modeId];
  return words ? `${short || name}: ${words}` : short || name;
}

/** «Привязанности»; null — потребность в записях не названа. */
export function planNeed(needId: string | null): string | null {
  const gen = needId ? NEED_NAMES_GEN[needId] : undefined;
  return gen ? gen.charAt(0).toUpperCase() + gen.slice(1) : null;
}
