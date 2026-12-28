import { CriticContent } from '../path/CriticScreen';
import { sheetEnter } from '../../hooks/openSheets';
import { useDiaryToMap } from './useDiaryToMap';

/** Итог записи с Карающим Критиком — экран поддержки; общий для мастера и быстрой записи. */
export function CriticDiaryDone({ goBack, afterDone, crisis }: {
  goBack: (then?: () => void) => void; afterDone?: () => void; crisis?: boolean;
}) {
  const toMap = useDiaryToMap(goBack);
  return (
    <div ref={sheetEnter} className="ex2-screen">
      <CriticContent from="diary" crisis={crisis} onBack={() => goBack(afterDone)} onMap={toMap} />
    </div>
  );
}
