import { createSheetLaunch } from '../sheetLaunch';

// «Мне очень плохо» снаружи «Ещё»: строка общего поиска (commandPalette/helpRow.ts).
const launch = createSheetLaunch();
export const requestCrisisOpen = launch.request;
export const useCrisisLaunch = launch.useOpen;
