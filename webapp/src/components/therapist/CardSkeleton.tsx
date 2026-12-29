// Силуэт карточки клиента: шапка прошлого раза, впервые — та же высота, что у tk-head (телефон 176, компьютер 118), и
// настоящие названия вкладок. Стили — styles/shell-skeletons.css (CSS карточки к силуэту оболочки ещё не приехал).
import { Skeleton } from '../Skeleton';
import type { ClientTab } from './clientSheetTypes';
import { Ghost } from './Ghost';
import { topTabOf } from './clientTabRoute';
import '../../styles/shell-skeletons.css';

const Names = ({ names, sub }: { names: string[]; sub?: boolean }) => (
  <div className={sub ? 'sks-tabs sks-tabs--sub' : 'sks-tabs'}>{names.map((name) => <span key={name}>{name}</span>)}</div>
);

/** `tab` внутри «Схем и плана» — и второй ряд вкладок. */
export function CardHeadSkeleton({ tab = 'overview' }: { tab?: ClientTab }) {
  return (
    <Ghost part="head" className="tk-head-bar">
      <div className="tk-head-bar" aria-hidden="true"><div className="sks-card-top tk-col">
        <div className="sks-card-head">
          <span className="ds-btn ds-btn--icon">←</span>
          <div className="sks-card-name"><Skeleton width={180} height={28} radius="var(--r-8)" /></div>
          <span className="sks-card-acts"><span className="ds-btn ds-btn--dark sks-card-note">+ Заметка</span><span className="ds-btn ds-btn--icon">⋯</span></span>
        </div>
        <Names names={['Обзор', 'Сессии', 'Задания', 'Схемы и план', 'Записи']} />
        {topTabOf(tab) === 'case' && <Names sub names={['Концептуализация', 'План', 'Карты', 'Тест']} />}
      </div></div>
    </Ghost>
  );
}
