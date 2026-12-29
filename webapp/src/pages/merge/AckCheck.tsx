import type { ReactNode } from 'react';
import '../../styles/consent-check.css';

// Галочка «я понимаю, что …» перед необратимым переносом аккаунта (MergePage, LinkDevicePage):
// без неё кнопка подтверждения недоступна. Зона нажатия — вся строка (.am-check, 44px).
export function AckCheck({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="am-check">
      <input
        type="checkbox"
        className="ds-check"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span>{children}</span>
    </label>
  );
}
