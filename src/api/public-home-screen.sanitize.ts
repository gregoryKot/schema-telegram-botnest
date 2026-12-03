import {
  PUBLIC_HOME_SCREEN_ACTIONS,
  PUBLIC_HOME_SCREEN_SURFACES,
} from './public-home-screen';

/** Публичный путь принимает ТОЛЬКО лендинг и страницу установки; иное — null. */
export function sanitizePublicHomeScreenMeta(
  meta: Record<string, unknown> | undefined,
): Record<string, unknown> | null {
  const action = meta?.action;
  const surface = meta?.surface;
  return typeof action === 'string' &&
    PUBLIC_HOME_SCREEN_ACTIONS.has(action) &&
    typeof surface === 'string' &&
    PUBLIC_HOME_SCREEN_SURFACES.has(surface)
    ? { action, surface }
    : null;
}
