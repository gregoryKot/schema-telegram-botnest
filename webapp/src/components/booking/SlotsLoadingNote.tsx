import { Skeleton } from '../Skeleton';
import { fieldLabel } from './fieldLabelStyle';

const DAY_WIDTHS = [119, 116, 117, 116, 118];

/** Подпись группы: высота строки — как у настоящей (fieldLabel). */
function Label({ width }: { width: number }) {
  return <div style={fieldLabel}><Skeleton width={width} height="1em" style={{ display: 'inline-block', verticalAlign: 'middle' }} /></div>;
}

/** Ряд чипов: тот же контейнер, что у настоящих, чтобы отступы совпали; классов чипа на плашках нет — они гасят заливку .skel. */
function ChipRow({ widths, height = 48, wrap }: { widths: number[]; height?: number; wrap?: boolean }) {
  return (
    <div className="pa-chips-line" style={{ flexWrap: wrap ? 'wrap' : 'nowrap', overflow: 'hidden' }}>
      {widths.map((w, i) => <Skeleton key={i} width={w} height={height} radius={0} style={{ flexShrink: 0 }} />)}
    </div>
  );
}

/**
 * Силуэт пикера, пока грузятся расписание и чанк: форматы, дни, времена — одна форма на все три места
 * (пикер, лендинг, страница /book). Поля появляются только после выбора времени, их в силуэте нет.
 */
export function SlotsLoadingNote({ formats = true }: { formats?: boolean }) {
  return (
    <div role="img" aria-label="Загружаю свободное время" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
      {formats && (
        <div>
          <Label width={110} />
          <ChipRow widths={[225, 162]} height={70} wrap />
        </div>
      )}
      <div>
        <Label width={96} />
        <ChipRow widths={DAY_WIDTHS} />
      </div>
      <div>
        <Label width={52} />
        {/* две части: на телефоне подпись пояса переносится, как настоящая */}
        <div style={{ fontSize: '0.75rem', margin: '0 0 8px', display: 'flex', flexWrap: 'wrap', gap: '0 4px' }}>
          <Skeleton width={240} height="1.5em" radius={4} />
          <Skeleton width={120} height="1.5em" radius={4} />
        </div>
        <div className="slot-part-label"><Skeleton width={36} height="1em" style={{ display: 'inline-block' }} /></div>
        <div className="pa-chips-line slot-grid">
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} height={48} radius={0} />)}
        </div>
      </div>
    </div>
  );
}
