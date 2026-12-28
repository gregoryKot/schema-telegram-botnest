import { useNavigate } from 'react-router-dom';
import { requestSelfMapOpen } from '../../sections/selfMapLaunch';
import { trackDoneNextStep } from '../../sections/today/trackHomeTile';

export function useDiaryToMap(goBack: (then?: () => void) => void) {
  const navigate = useNavigate();
  return () => {
    trackDoneNextStep({ from: 'mode_diary', to: 'map' });
    goBack(() => { requestSelfMapOpen(); navigate('/more'); });
  };
}
