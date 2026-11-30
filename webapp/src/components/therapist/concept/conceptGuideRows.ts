import { api } from '../../../api';
import type { GuideClientContextFrom, GuideClientContextKind } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { GuideLink } from '../guide/GuideLinkRows';

/** Событие открытия строки блока «В справочнике» / «Справочник советует»: откуда и что открыто, без клиента и записи. */
export const trackGuideOpen = (from: GuideClientContextFrom, kind: GuideClientContextKind) =>
  api.trackEvent('guide_client_context_open', { from, kind });

export const guideRows = (ids: readonly string[], name: (id: string) => string | undefined, sub: string): GuideLink[] =>
  ids.flatMap((id) => { const n = name(id); return n ? [{ id, name: n, sub }] : []; });
