import { useState } from 'react';
import { PaperAlert } from './PaperAlert';

/** Блок не загрузился: плашка с «Повторить», занятой, пока идёт повтор. */
export function LoadFailedAlert({ title, onRetry }: { title: string; onRetry: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const retry = () => { setBusy(true); void onRetry().finally(() => setBusy(false)); };
  return <PaperAlert title={title} onRetry={retry} retrying={busy} />;
}
