/**
 * URL для краш-телеметрии — только схема+хост+путь: во фрагменте живут креденшелы (initData мини-аппа,
 * access_token), а репорт уходит в лог и DM админу. */
export function telemetryUrl(
  href: string | undefined | null,
): string | undefined {
  if (!href) return undefined;
  // Всё от первого '#' или '?' — потенциальный секрет, режем безусловно.
  const withoutSecrets = href.split('#')[0].split('?')[0].trim();
  return withoutSecrets ? withoutSecrets.slice(0, 200) : undefined;
}
