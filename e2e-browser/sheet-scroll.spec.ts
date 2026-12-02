// Полноэкранный лист на телефоне прокручивается до конца (инцидент 2026-11-09,
// docs/INCIDENTS.md). Лист «История» (HistorySheet: u-sheet-grid → шапка + .page)
// на ≤767 не прокручивался: правило телефона `.page { overflow: visible; height:
// auto }` (index.css) снимало прокрутку, а грид листа — fixed с overflow: hidden,
// и низ истории («Неделя» ниже второй плитки, «Карточка недели») был недоступен.
// jsdom раскладку не считает, поэтому замер — здесь, на прод-сборке: у содержимого
// листа есть своя прокрутка, и последний элемент после неё виден в окне.
import { test, expect } from './support/test';
import { asTherapist } from './support/therapistCabinet';
import { localDateStr } from '../shared/src/utils/format';
import { PROPOSED_MODES } from '../shared/src/schemaTherapy/content/modeProposed';

const NEEDS = ['attachment', 'autonomy', 'expression', 'play', 'limits'];
const PHONES = [
  { name: 'iPhone 14', width: 390, height: 844 },
  { name: 'Android 360×640', width: 360, height: 640 },
];

for (const phone of PHONES) {
  test(`${phone.name}: лист «История» прокручивается до конца`, async ({
    page,
    api,
  }) => {
    // Неделя оценок, сегодняшний день заполнен целиком — трекер откроется на «Готово».
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      api.ratingsByDay.set(
        localDateStr(d),
        Object.fromEntries(NEEDS.map((id, k) => [id, ((i + k) % 9) + 1])),
      );
    }
    await page.setViewportSize({ width: phone.width, height: phone.height });
    await page.goto('/today');
    await page.getByRole('button', { name: /^Трекер/ }).click();
    await page.getByRole('button', { name: 'История →' }).click();

    const sheet = page.locator('.u-sheet-grid');
    await expect(sheet.getByRole('heading', { name: /История/ })).toBeVisible();
    await sheet.getByRole('tab', { name: 'Неделя' }).click();

    const scroller = sheet.locator(':scope > .page');
    const { overflowY, scrollHeight, clientHeight } = await scroller.evaluate(
      (el) => ({
        overflowY: getComputedStyle(el).overflowY,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }),
    );
    // Неделя на телефоне длиннее окна — иначе проверка ничего не доказывает.
    expect(scrollHeight).toBeGreaterThan(clientHeight);
    expect(['auto', 'scroll']).toContain(overflowY);

    await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const last = scroller.locator('*:visible').last();
    const box = await last.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(phone.height + 1);
  });
}

// Лист .ex-screen (класс остался только у сомнения в режиме)
// держит на телефоне одно правило styles/ex-legacy.css: `.ex-screen .page` возвращает себе
// прокрутку поверх телефонного `.page { overflow: visible }` (класс 24 docs/INCIDENTS.md).
// Замер тот же, на листе «Сравни с похожими» (diary/ModeDoubtSheet.tsx): последняя карточка
// после прокрутки видна целиком (нижняя «Оставляю: …» липкая и видна всегда — не мерило).
for (const phone of PHONES) {
  test(`${phone.name}: лист .ex-screen «Сравни с похожими» прокручивается до конца`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('why_seen_v1', '1'));
    await page.setViewportSize({ width: phone.width, height: phone.height });
    await page.goto('/diary');
    await page.getByRole('button', { name: 'Записать' }).click();
    const entry = page.getByRole('dialog', { name: 'Дневник' });
    await entry.getByRole('radio', { name: 'Режим' }).click();
    await entry.getByRole('button', { name: 'Заполнить подробно →' }).click();
    await page
      .getByRole('button', { name: 'Знаю режим – выбрать из списка' })
      .click();
    await page.getByRole('button', { name: /^Уязвимый Ребёнок/ }).click();
    await page
      .getByRole('button', { name: 'Сомневаешься? Сравни с похожими' })
      .click();

    const scroller = page.locator('.ex-screen > .page');
    await expect(scroller.getByText('сейчас выбран')).toBeVisible();
    const { overflowY, scrollHeight, clientHeight } = await scroller.evaluate(
      (el) => ({
        overflowY: getComputedStyle(el).overflowY,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }),
    );
    // Карточек сравнения больше, чем входит в окно, — иначе проверка ничего не доказывает.
    expect(scrollHeight).toBeGreaterThan(clientHeight);
    expect(['auto', 'scroll']).toContain(overflowY);

    await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const last = scroller.getByRole('button', { name: 'Это ближе' }).last();
    await expect(last).toBeInViewport({ ratio: 1 });
  });
}

// «Справочник» терапевта прокручивается на планшете и компьютере (редизайн 2026-11, b35).
// Раздел рисовал .ds-page прямо в .canvas (overflow: hidden) без .page: на ≥768 колесо не
// двигало страницу, группы ниже окна («Здоровые режимы») были недоступны; на телефоне
// прокрутка была (там листает окно). Замер тот же: у раздела есть своя прокрутка, и
// последняя строка после колеса мыши видна в окне.
const WIDE = [
  { name: 'планшет 768', width: 768, height: 1024 },
  { name: 'компьютер 1280', width: 1280, height: 800 },
];

for (const size of WIDE) {
  test(`${size.name}: «Справочник» терапевта прокручивается до последней группы`, async ({
    page,
    api,
    isMobile,
  }) => {
    await asTherapist(page, api); // кабинет с офлайн-клиентом (support/therapistCabinet.ts)
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/cabinet/guide');
    await expect(
      page.getByRole('heading', { name: 'Справочник' }),
    ).toBeVisible();
    const last = page.getByRole('button', {
      name: PROPOSED_MODES.at(-1)!.name,
    }); // последняя строка листа «Неофициальные режимы»
    await expect(last).toBeAttached();

    const scroller = page.locator('.canvas .page');
    await expect(scroller).toBeVisible();
    const { overflowY, scrollHeight, clientHeight } = await scroller.evaluate(
      (el) => ({
        overflowY: getComputedStyle(el).overflowY,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      }),
    );
    // Группы встают сеткой по рядам и в WebKit: последняя — в нижнем ряду (колонками WebKit ставил её на середину).
    const tops = await page
      .locator('.gr-list--groups > .sg-group')
      .evaluateAll((gs) => gs.map((g) => g.getBoundingClientRect().top));
    expect(tops.at(-1)!).toBeGreaterThanOrEqual(Math.max(...tops) - 1);
    // Режимов больше, чем входит в окно, — иначе проверка ничего не доказывает.
    expect(scrollHeight).toBeGreaterThan(clientHeight);
    expect(['auto', 'scroll']).toContain(overflowY);

    // В мобильном WebKit колеса нет (Playwright бросает), а две колонки групп он делит иначе: последняя
    // группа не внизу. Ставим её к нижнему краю списка и сверяем рамки строки, списка и окна.
    if (isMobile) {
      await last.evaluate((el) => {
        const list = el.closest('.page')!;
        list.scrollTop +=
          el.getBoundingClientRect().bottom -
          list.getBoundingClientRect().bottom;
      });
      await expect
        .poll(() =>
          last.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const s = el.closest('.page')!.getBoundingClientRect();
            const low = Math.min(s.bottom, window.innerHeight);
            return r.top >= s.top - 1 && r.bottom <= low + 1
              ? 'видна'
              : `вне: строка ${r.top}–${r.bottom}, список ${s.top}–${s.bottom}, окно ${window.innerHeight}`;
          }),
        )
        .toBe('видна');
    } else {
      await page.mouse.move(size.width - 200, size.height / 2);
      await page.mouse.wheel(0, scrollHeight);
      await expect(last).toBeInViewport({ ratio: 1 });
    }
  });
}

// Лист записи «Справочника» на телефоне (#1859): шапка («Закрыть») остаётся на месте при прокрутке и при
// смене вкладки, вкладки липнут под ней и не перекрывают первый блок панели.
test('телефон: лист справочника — шапка на месте, вкладки не лежат на первом блоке', async ({
  page,
  api,
}) => {
  await asTherapist(page, api);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/cabinet/guide');
  await page.getByRole('button', { name: 'Уязвимый Ребёнок' }).first().click();
  const body = page.locator('.cfs-body');
  await expect(body).toBeVisible();

  const box = async (sel: string) =>
    (await page.locator(sel).first().boundingBox())!;
  // В покое первый блок панели ниже полосы вкладок с зазором.
  const tabs0 = await box('.gd-tabs');
  const first0 = await box('.gd-panel:not([hidden]) > *');
  expect(first0.y - (tabs0.y + tabs0.height)).toBeGreaterThanOrEqual(12);

  await body.evaluate((el) => el.scrollTo(0, 600));
  await page.getByRole('tab', { name: 'Теория' }).click();
  // Плавная прокрутка к началу панели: ждём, пока тело перестанет ехать.
  await expect
    .poll(async () => {
      const a = await body.evaluate((el) => el.scrollTop);
      await page.waitForTimeout(100);
      return a === (await body.evaluate((el) => el.scrollTop));
    })
    .toBe(true);
  const head = await box('.cfs-head');
  const bodyBox = (await body.boundingBox())!;
  const tabs = await box('.gd-tabs');
  const first = await box('.gd-panel:not([hidden]) > *');
  expect(head.y).toBeGreaterThanOrEqual(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(Math.abs(tabs.y - (head.y + head.height))).toBeLessThanOrEqual(1); // низ шапки = верх полосы
  expect(Math.abs(tabs.y - bodyBox.y)).toBeLessThanOrEqual(1); // прилипла к верху тела под шапкой
  expect(first.y).toBeGreaterThanOrEqual(tabs.y + tabs.height); // первая строка не под полосой
  // Сплошной запас полосы под чертой вкладок: уходящая строка режется не по самой черте.
  const strip = await box('.gd-tabs .lt-strip');
  expect(
    tabs.y + tabs.height - (strip.y + strip.height),
  ).toBeGreaterThanOrEqual(12);
  // Верхний отступ тела снят: sticky не зависит от того, как движок считает padding скроллера.
  expect(await body.evaluate((el) => getComputedStyle(el).paddingTop)).toBe(
    '0px',
  );
});
