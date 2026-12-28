import { useState } from 'react';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { Skeleton } from '../Skeleton';
import { SelfMapScreen } from './SelfMapScreen';
import { CriticSheet } from '../path/CriticScreen';
import { PathHeader } from '../path/PathHeader';
import { useSelfMapData } from '../../hooks/useSelfMapData';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api';
import { usePatternLayer } from '../../sections/schemas/usePatternLayer';
import { PATTERNS_PATH } from '../../sections/schemas/patternRoute';
import { SELF_MAP_LINK_EVENT, type SelfMapLinkTarget } from '../../../../shared/src/share/analytics';
import '../../styles/self-map.css';
import { FocusTrap } from '../FocusTrap';
import { PaperAlert } from '../paper/PaperAlert';

/**
 * Точка монтирования карты себя: данные грузятся только когда карту открыли.
 * «Что дальше»: тест схем и потребности ведут в свои разделы, остальное — в разбор случая.
 */
export function SelfMapOverlay({
  onClose,
  onStartCase,
  onOpenTracker,
  onOpenSchema,
}: {
  onClose: () => void;
  onStartCase: () => void;
  onOpenTracker: () => void;
  onOpenSchema: (opts?: { startTest?: boolean }) => void;
}) {
  const goBack = useHistorySheet(onClose);
  const { map, next, origins, focus, failed, retry } = useSelfMapData();
  // Режим и схема открываются тем же экраном паттерна, что в «Моих паттернах» (PatternSheet поверх карты).
  const pat = usePatternLayer();
  const [critic, setCritic] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const track = (to: SelfMapLinkTarget) => { void api.trackEvent(SELF_MAP_LINK_EVENT, { to }); };

  if (!map || !next || !origins || !focus) {
    return (
      <FocusTrap label="Моя карта"><div className="ex2-screen"><div className="pt-page">
        <PathHeader onBack={() => goBack()} step={null} label="Закрыть" />
        <h1 className="pt-title">Моя карта</h1>
        {failed ? <PaperAlert title="Не удалось загрузить карту" sign="cup" onRetry={() => void retry()} /> : <div className="sm-skel" aria-hidden>
          <Skeleton width="100%" height={104} radius="var(--r-28)" />
          <Skeleton width="100%" height={160} radius="var(--r-28)" />
          <Skeleton width="100%" height={88} radius="var(--r-28)" />
        </div>}
      </div></div></FocusTrap>
    );
  }

  return (
    <FocusTrap label="Моя карта"><>
      <SelfMapScreen
        map={map}
        next={next}
        origins={origins}
        focus={focus}
        onBack={() => goBack()}
        // Экран ответа появится следующей частью пути: меняется только эта цель.
        onReply={() => { track('reply'); goBack(onStartCase); }}
        onOpenCritic={() => setCritic(true)}
        onNewCase={() => { track('new_case'); goBack(onStartCase); }}
        onPickMode={(id) => { track('mode'); pat.openPattern('mode', id); }}
        onPickSchema={(id) => { track('schema'); pat.openPattern('schema', id); }}
        onOpenPatterns={() => {
          track('patterns');
          // Карту открыли из самих «Моих паттернов» — достаточно закрыть её.
          goBack(pathname === PATTERNS_PATH ? undefined : () => navigate(PATTERNS_PATH));
        }}
        onStartTest={() => { track('ysq_test'); goBack(() => onOpenSchema({ startTest: true })); }}
        onNextStep={(id) => goBack(() => {
          if (id === 'ysq_test') onOpenSchema({ startTest: true });
          else if (id === 'needs_week') onOpenTracker();
          else onStartCase();
        })}
      />
      {critic && <CriticSheet onClose={() => setCritic(false)} />}
      {pat.layer}
    </></FocusTrap>
  );
}
