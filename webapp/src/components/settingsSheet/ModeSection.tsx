import { SField, SRow } from './ui';
import { ModeSwitch } from '../appShell/ModeSwitch';

// Строки «Режим» и «Аккаунт» листа «Профиль» у терапевта (#902). onSelect приходит только для другого
// режима; родитель закрывает лист и переключает. /account — вне AppShell, с телефона из кабинета другого
// пути туда нет. Снятие роли — под листами, рядом с удалением аккаунта.
export function ModeSection({ therapistMode, onSelect, onOpenAccount }: {
  therapistMode: boolean; onSelect: (on: boolean) => void; onOpenAccount: () => void;
}) {
  return (<>
    <SField id="s-mode" title="Режим" sub="Кабинет — клиенты и концептуализации; клиент — свой дневник и практики">
      <ModeSwitch variant="sheet" value={therapistMode} onChange={onSelect} />
    </SField>
    <SRow title="Аккаунт и способы входа" sub="Привязки, двухфакторная защита, выход" onClick={onOpenAccount} />
  </>);
}
