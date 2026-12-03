// Тема до первой отрисовки (localStorage → data-theme), чтобы не мигать белым.
// Раньше жил инлайн-<script> в index.html, но CSP (src/main.ts, scriptSrc без
// 'unsafe-inline') инлайн не исполняет — защита от белой вспышки не работала.
// Подключается синхронно из <head> (`<script src="/theme.js">`, без async/defer),
// поэтому выполняется до первого кадра. Тест: webapp/src/themeScript.test.ts.
// Новую логику сюда не добавлять: файл грузится на критическом пути.
(function () {
  var t = null;
  try {
    // Приватный режим / заблокированные данные сайта: доступ может бросить.
    t = localStorage.getItem('app_theme');
  } catch (e) {
    t = null;
  }
  // Визитка (kotlarewski.*): бумага белая/чёрная и тема системы, пока выбора нет (--pq-paper, useTheme(true)).
  var card = /(^|\.)kotlarewski\./.test(location.hostname);
  if (card && t !== 'dark' && t !== 'light') {
    try {
      t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {}
  }
  var root = document.documentElement;
  if (t === 'dark') root.setAttribute('data-theme', 'dark');
  root.style.background = t === 'dark' ? (card ? '#111111' : '#14141a') : card ? '#ffffff' : '#f6f2eb';
  root.style.colorScheme = t === 'dark' ? 'dark' : 'light';
})();
