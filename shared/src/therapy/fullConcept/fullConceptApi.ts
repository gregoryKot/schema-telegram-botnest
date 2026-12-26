// Ручки «Полной концептуализации» (только терапевт), отдельным модулем, как planApi.ts.
import type { UserId } from '../../userId';
import type { FullConceptView } from './api';
import type { FullConceptDoc } from './types';

interface FullConceptTransport {
  get<T>(path: string, opts?: { fresh?: boolean }): Promise<T>;
  putJson<T>(
    path: string,
    body: unknown,
    opts?: { keepalive?: boolean },
  ): Promise<T>;
}

const BASE = '/api/therapy/full-concept';

export const createFullConceptApi = (t: FullConceptTransport) => ({
  getFullConcept: (clientId: UserId, opts?: { fresh?: boolean }) =>
    t.get<FullConceptView>(`${BASE}/${clientId}`, opts),
  saveFullConcept: (
    clientId: UserId,
    body: { baseVersion: string | null; patch: FullConceptDoc },
    opts?: { keepalive?: boolean },
  ) => t.putJson<FullConceptView>(`${BASE}/${clientId}`, body, opts),
});
