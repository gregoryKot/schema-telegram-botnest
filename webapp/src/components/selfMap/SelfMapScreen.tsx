import { useMemo } from 'react';
import { PathHeader } from '../path/PathHeader';
import { PathMore } from '../path/PathMore';
import { usePathStep } from '../path/usePathStep';
import { MapFocusBlocks } from './MapFocusBlocks';
import { MapActions } from './MapActions';
import { MapDetails, type MapDetailsProps } from './MapDetails';
import type { MapFocus } from '../../../../shared/src/map/mapFocus';
import { glue } from '../../../../shared/src/utils/typo';
import { sheetEnter } from '../../hooks/openSheets';
import '../../styles/self-map.css';

/**
 * «Моя карта»: кто поддерживает, кто выходит вперёд, кого прикрывает — и одна главная кнопка.
 * Карта не рисуется руками, складывается из разборов; дорожки и схемы — под «Подробнее о карте».
 */
export function SelfMapScreen({ focus, onBack, onReply, onOpenCritic, onNewCase, ...details }: MapDetailsProps & {
  focus: MapFocus;
  onBack: () => void;
  onReply: () => void;
  onOpenCritic: () => void;
  onNewCase: () => void;
}) {
  const { step } = usePathStep();
  const pattern = useMemo(() => focus.pattern && glue(focus.pattern), [focus.pattern]);
  return (
    <div ref={sheetEnter} className="ex2-screen">
      <div className="pt-page">
        <PathHeader onBack={onBack} step={step} label="Закрыть" />
        <h1 className="pt-title">Моя карта</h1>
        {pattern && <p className="pt-lead">{pattern}</p>}
        <MapFocusBlocks focus={focus} />
        <PathMore title="Подробнее о карте" body="sm-details">
          <MapDetails {...details} />
        </PathMore>
        <MapActions focus={focus} onReply={onReply} onOpenCritic={onOpenCritic} onNewCase={onNewCase} />
      </div>
    </div>
  );
}
