import { useEffect } from 'react';
import type { Open } from './conceptGraphOpen';

/** Просьба снаружи открыть редактор (тап по схеме или режиму в сводке); `n` растёт с каждой — повторный тап открывает снова. */
export type OpenRequest = {
  kind: 'mode' | 'schema';
  id: string;
  n: number;
} | null;

export function useOpenRequest(
  request: OpenRequest | undefined,
  setOpen: (o: Open) => void,
) {
  useEffect(() => {
    if (request) setOpen({ kind: request.kind, id: request.id });
  }, [request, setOpen]);
}
