import { lazy, Suspense } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { GlyphArrowLeft } from '../../components/exercises/ExScreen';
import { hueStyle } from '../../lib/tone';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { SignHero } from '../../components/paper/SignHero';
import { glue } from '../../../../shared/src/utils/typo';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { Cluster } from '../../components/art/PaperArtSigns';
import { FocusTrap } from '../../components/FocusTrap';
const ModeMapViewer = lazy(() => import('../../components/ModeMapViewer').then(m => ({ default: m.ModeMapViewer })));
const MODES = ENTITY_LOOK.modes;

/** Баннер «Графические карты» — виден, только если карты есть: лист неба режимов, знак
 *  режимов крупно с тенью-вырезкой справа (как плитки «Сегодня»), весь лист — тап-цель. */
export function ModeMapBanner({ count, onOpen }: { count: number; onOpen: () => void }) {
  return (
    <button className="pp-paper cs-banner" style={hueStyle(MODES.hue)} onClick={onOpen}>
      <span className="cs-banner-text">
        <span className="cs-title">{glue('Графические карты')}</span>
        <span className="cs-banner-sub">{glue(count === 1 ? 'Схема того, как режимы развиваются на триггер' : `${count} ${pluralRu(count, 'карта', 'карты', 'карт')} · как режимы развиваются на триггер`)}</span>
        <span className="pp-arrow cs-banner-arrow" aria-hidden="true">→</span>
      </span>
      <span className="cs-banner-art" aria-hidden="true"><SignHero sign={MODES.sign} /></span>
    </button>
  );
}

export function MyModeMapSheet({ onClose }: { onClose: () => void }) {
  const goBack = useHistorySheet(onClose);
  return (
    <FocusTrap label="Карта режимов"><div className="cs-sheet mmv" style={hueStyle(MODES.hue)}>
      <div className="ds-sheet-head">
        <button type="button" onClick={goBack} className="ds-back"><GlyphArrowLeft /> Назад</button>
        <h2 className="ds-h2">{glue('Графические карты')}</h2><Cluster size="row" />
      </div>
      <div className="cs-sheet-body">
        <Suspense fallback={null}><ModeMapViewer /></Suspense>
      </div>
    </div></FocusTrap>
  );
}
