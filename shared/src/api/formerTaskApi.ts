// Задания бывшего терапевта: какие клиент вправе стереть и само стирание (К5 #1973).
// Отдельным модулем: sharedApi.ts и api.ts под храповиком размера (правило №10).
import type { ApiTransport } from './sharedApi';

export const createFormerTaskApi = (t: ApiTransport) => ({
  getRemovableTaskIds: () => t.get<number[]>('/api/therapy/tasks/former'),
  removeFormerTherapistTask: (id: number) =>
    t.del(`/api/therapy/tasks/${id}/former`),
});
