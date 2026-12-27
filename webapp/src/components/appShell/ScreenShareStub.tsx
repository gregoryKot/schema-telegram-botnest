import { toggleScreenShare } from './toggleScreenShare';
import { useTr } from '../../utils/addressForm';

/** Заглушка на месте скрытого экрана; она же говорит, как показать карточку. */
export function ScreenShareStub() {
  const tr = useTr();
  return (
    <div className="ds-card ss-stub" role="status">
      <p className="ds-label">Скрыто: показ экрана</p>
      <p className="ds-empty">Пока идёт показ, здесь не видно других клиентов и личных данных. {tr('Чтобы показать карточку клиента, сначала открой её, потом включи показ.', 'Чтобы показать карточку клиента, сначала откройте её, потом включите показ.')}</p>
      <button type="button" className="ds-btn ds-btn--secondary" onClick={() => toggleScreenShare(true)}>Выключить показ экрана</button>
    </div>
  );
}
