// Контракт подвала завершённой быстрой практики «Здесь и сейчас»; вёрстка — PracticeDoneFooterSite.
export interface PracticeDoneFooterProps {
  count: number | null;
  onShare: () => void;
  /** Зовётся один раз при показе — record прохождения (read-after-write). */
  onShown?: () => void;
}
