import { createSheetLaunch } from './sheetLaunch';

// «Открыть «Карту себя»» снаружи «Ещё»: ссылка запуска `selfmap` из уведомления
// «Повторы недели» (useStartParam → EntryFlows).
const launch = createSheetLaunch();
export const requestSelfMapOpen = launch.request;
export const useSelfMapLaunch = launch.useOpen;
