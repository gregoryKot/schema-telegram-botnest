export interface SchemaFlashcardProps {
  onClose: () => void;
  onOpenTracker?: () => void;
  /** Карточка дошла до сервера. */
  onComplete?: () => void;
  onSaveFailed?: (retry: () => void) => void;
  /** Открыта из задания: сразу к шагам, без вступления с дыханием. */
  fromTask?: boolean;
}
