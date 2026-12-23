import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type TherapistCustomMode } from '../../api';

// 'failed' ≠ пустой список — сбой загрузки не равен «режимов нет».
export type CustomModesState = TherapistCustomMode[] | 'failed';

/** id своего режима в палитре карты и в пунктах «Что делали» — не пересекается с id справочника. */
export const customModeId = (m: Pick<TherapistCustomMode, 'id'>): string => `cm_${m.id}`;

const NO_MODES: CustomModesState = [];
export const isCustomModeId = (id: string): boolean => id.startsWith('cm_');

// Строка отказа в палитре — тупик: отчёт наверх (№14), в нём только статус или тип сбоя.
const fetchModes = (): Promise<CustomModesState> => api.listCustomModes().catch((e: unknown) => {
  reportClientError({ message: 'custom modes load failed', section: 'therapist.modeMap', error: e }); return 'failed' as const;
});

export function useCustomModes() {
  const { data: modes, setData: setModes } = useAsyncData<CustomModesState>(fetchModes, NO_MODES);
  return [modes, setModes] as const;
}
