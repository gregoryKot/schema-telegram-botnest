import { useTr } from '../../utils/addressForm';
import { Leaf } from '../../components/art/PaperArtSigns';
import { CustomizeLink } from '../../components/customize/CustomizeGear';
import { glue } from '../../../../shared/src/utils/typo';
import { avatarInitial, daysWord } from './profileModel';
import { Avatar } from '../../components/Avatar';

interface Props { displayName: string | null | undefined; totalDays: number; onCustomize: () => void }

// Одна шапка на любой ширине (#906): аватар, «Мой профиль / N дней с тобой», Leaf, «Настроить экран».
// «Мой путь» — имя плитки ленты ниже, «Настройки» — строкой внизу экрана и в боковой панели.
export function ProfileHeader({ displayName, totalDays, onCustomize }: Props) {
  const tr = useTr();
  const name = displayName?.trim() ?? '';
  return (
    <div className="pp-block pp-block--head cpf-block"><div className="cpf-head">
      <Avatar initials={avatarInitial(name)} className="cpf-avatar" />
      <div className="cpf-head-text">
        <div className="ds-eyebrow">Кабинет</div>
        <h1 className="ds-h1">Мой <i>профиль</i></h1>
        {(name || totalDays > 0) && (
          <div className="ds-sub cpf-head-sub">
            {name && <span className="cpf-head-name">{name}</span>}{name && totalDays > 0 ? ' · ' : ''}
            {totalDays > 0 && glue(`${totalDays} ${daysWord(totalDays)} ${tr('с тобой', 'с вами')} в приложении`)}
          </div>
        )}
      </div>
      <Leaf size="hero" />
      <div className="cpf-head-actions">
        <CustomizeLink onClick={onCustomize} />
      </div>
    </div></div>
  );
}
