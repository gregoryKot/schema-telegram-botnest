import { useTr } from '../../utils/addressForm';
import { SceneMap } from '../art/SceneMap';
import { EmptyScene } from '../paper/EmptyScene';

const MapArt = () => <SceneMap />;

// Пустой холст любой графической карты: что сделать первым. Холст бывает только на
// компьютере и планшете (на телефоне вкладка показывает ModeMapTab без холста),
// поэтому подсказка — про панель слева.
export function CanvasEmpty() {
  const tr = useTr();
  return (
    <div className="mm2-canvas-empty">
      <EmptyScene block art={MapArt} title="Карта пуста"
        text={tr('Кликай по режиму в панели слева или перетащи его на холст', 'Кликайте по режиму в панели слева или перетащите его на холст')} />
    </div>
  );
}
