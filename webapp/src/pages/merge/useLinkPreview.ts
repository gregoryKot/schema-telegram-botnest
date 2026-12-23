import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { humanizeThrown } from '../../../../shared/src/api/humanizeError';
import type { LinkFailOutcome } from './linkFailModel';
import { reportLinkPreviewFailure } from './linkPreviewReport';
import type { LinkPreview } from './useLinkTicket';

type PreviewLoad =
  | { preview: LinkPreview; error?: never; outcome?: never }
  | { preview?: never; error: string; outcome: LinkFailOutcome };

/** Сводка билета привязки; не загрузилась — текст тупика и исход для отчёта. */
export function useLinkPreview(call: (path: string) => Promise<unknown>) {
  const fetcher = useCallback(() => call('preview').then(
    (p): PreviewLoad => ({ preview: p as LinkPreview }),
    (e: unknown): PreviewLoad => ({ error: humanizeThrown(e, 'Не получилось'), outcome: reportLinkPreviewFailure(e) }),
  ), [call]);
  const { data } = useAsyncData<PreviewLoad | null>(fetcher, null);
  return { preview: data?.preview ?? null, error: data?.error ?? null, failOutcome: data?.outcome ?? null };
}
