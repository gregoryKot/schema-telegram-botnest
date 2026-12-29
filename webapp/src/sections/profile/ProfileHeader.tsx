import { useTr } from '../../utils/addressForm';
import { Leaf } from '../../components/art/PaperArtSigns';
import { CustomizeLink } from '../../components/customize/CustomizeGear';
import { glue } from '../../../../shared/src/utils/typo';
import { avatarInitial, daysWord } from './profileModel';
import { PageHeader } from '../../components/PageHeader';
import { Avatar } from '../../components/Avatar';

interface Props { displayName: string | null | undefined; totalDays: number; onCustomize: () => void }

// Одна шапка на любой ширине (#906): аватар, «Мой профиль / N дней с тобой», Leaf, «Настроить экран».
// «Мой путь» — имя плитки ленты ниже, «Настройки» — строкой внизу экрана и в боковой панели.
export function ProfileHeader({ displayName, totalDays, onCustomize }: Props) {
  const tr = useTr();
  const name = displayName?.trim() ?? '';
  return (
    <PageHeader eyebrow="Кабинет" title="Мой профиль"
      lead={<Avatar initials={avatarInitial(name)} size="l" />}
      sub={(name || totalDays > 0) && <>
        {name && <span>{name}</span>}{name && totalDays > 0 ? ' · ' : ''}
        {totalDays > 0 && glue(`${totalDays} ${daysWord(totalDays)} ${tr('с тобой', 'с вами')} в приложении`)}
      </>}
      actions={<CustomizeLink onClick={onCustomize} />}
      sign={<Leaf size="hero" />} />
  );
}
