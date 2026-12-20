// jsdom ≥31.2 принёс свой matchMedia, а он не следует за window.innerWidth, на котором
// держатся тесты раскладки (isPhoneLayout без matchMedia — по ширине). Тесты, которым
// нужен matchMedia, ставят свой.
if (typeof window !== 'undefined' && 'matchMedia' in window) {
  Object.defineProperty(window, 'matchMedia', { value: undefined, writable: true, configurable: true });
}
