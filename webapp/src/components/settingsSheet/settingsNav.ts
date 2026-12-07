// Разделы листа «Настройки» — цветные листы в порядке листа (SettingsSheet.tsx; сверка «оглавление
// совпадает с разделами» — SettingsSheet.test.tsx). У терапевта первым — «Кабинет», крупнее прочих.
// parts — что внутри листа ищет общий поиск отдельной строкой (у «Профиля» — имя, обращение, режим).
import type { SignKey } from '../../../../shared/src/theme/entityLook';

export interface SettingsPart { id: string; label: string; find: string } // find — что внутри: по нему ищет общий поиск
export interface SettingsNavItem extends SettingsPart { hue: number; sign: SignKey | 'brand'; lead?: boolean; parts?: SettingsPart[] }

const part = (id: string, label: string, find: string): SettingsPart => ({ id, label, find });
const sheet = (p: SettingsPart, hue: number, sign: SettingsNavItem['sign'], extra?: Partial<SettingsNavItem>): SettingsNavItem => ({ ...p, hue, sign, ...extra });

export function settingsNav({ therapist, modeSwitch, homeIcon }: {
  therapist: boolean; // роль специалиста: «Кабинет» вместо «Мой терапевт», заявки «Специалист» нет
  /** Есть переключатель «Клиент · Терапевт» (строка «Режим» в «Профиле»). */
  modeSwitch: boolean;
  /** Показывается строка «Значок на экране» в «Оформлении» (homeIconMode() не null). */
  homeIcon: boolean;
}): SettingsNavItem[] {
  const profile = sheet(part('s-profile', 'Профиль', 'Имя, обращение'), 240, 'grounded', { parts: [
    part('s-name', 'Имя', 'Имя в приложении'),
    part('s-address', 'Обращение', 'На «ты» или на «вы»'),
    ...(modeSwitch ? [part('s-mode', 'Режим', 'Клиент или терапевт, кабинет')] : []),
  ] });
  const look = sheet(part('s-appearance', 'Оформление', 'Меньше движения, анимация'), 290, 'leaf',
    homeIcon ? { parts: [part('s-home', 'Значок на экране', 'Установить приложение')] } : undefined);
  return [
    ...(therapist ? [sheet(part('s-cabinet', 'Кабинет', 'Открыть кабинет терапевта, пригласить клиента'), 25, 'talk', { lead: true })] : []),
    profile,
    sheet(part('s-notifications', 'Уведомления', 'Напоминания, итоги дня, время, частота, тихие часы, часовой пояс'), 145, 'pause'),
    look,
    ...(therapist ? [] : [sheet(part('s-therapist', 'Мой терапевт', 'Код от терапевта, доступ к карточкам и профилю'), 25, 'talk')]),
    sheet(part('s-partner', 'Партнёр', 'Приглашение в пару, вход по коду'), 110, 'together'),
    sheet(part('s-share', 'Поделиться', 'Пригласить друга, сводка для терапевта'), 70, 'join'),
    ...(therapist ? [] : [sheet(part('s-specialist', 'Стать специалистом', 'Стать специалистом, заявка'), 195, 'roots')]),
    sheet(part('s-about', 'О приложении', 'Зачем это всё, пять потребностей, об авторе'), 195, 'brand'),
    sheet(part('s-data', 'Данные', 'Конфиденциальность, скачать мои данные, удалить аккаунт'), 310, 'limits'),
  ];
}

/** Вид листа по id раздела: SSection берёт оттенок и знак отсюда — второго списка нет. */
export function sectionLook(id: string): SettingsNavItem | undefined {
  return settingsNav({ therapist: true, modeSwitch: true, homeIcon: true }).find((s) => s.id === id)
    ?? settingsNav({ therapist: false, modeSwitch: false, homeIcon: false }).find((s) => s.id === id);
}
