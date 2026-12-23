import { api, reportClientError, type ModeMapMeta } from '../../api';
import type { ClientModeMap } from './ClientWheelProvider';

export type FirstMap = { maps: ModeMapMeta[]; map: ClientModeMap | null; mapFailed: boolean };

export const reportViewerFailure = (what: string, error: unknown) => reportClientError({ message: `mode map viewer: ${what} load failed`, section: 'modeMap.viewer', error });

/** Список карт клиента и сразу первая из него; сбой первой не прячет список. */
export async function fetchFirstMap(): Promise<FirstMap> {
  const maps = await api.listMyModeMaps().catch((e: unknown) => { reportViewerFailure('list', e); throw e; });
  if (!maps.length) return { maps, map: null, mapFailed: false };
  try {
    return { maps, map: await api.getMyModeMap(maps[0].id), mapFailed: false };
  } catch (e) {
    reportViewerFailure('map', e);
    return { maps, map: null, mapFailed: true };
  }
}
