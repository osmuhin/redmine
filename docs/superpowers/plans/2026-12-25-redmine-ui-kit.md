# Redmine UI Kit Implementation Plan

> **Изменение объёма.** Раздел 06 «AI и чат» и связанные с ним варианты R3 исключены из UI-кита. Задачи 17 и 18 исходного плана больше не применяются. Актуальный состав — [пять разделов и 134 варианта](../ui-kit-verification.md).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Собрать переиспользуемые компоненты Redmine и интерактивный каталог `/ui-kit` по девяти доскам Penpot.

**Architecture:** Общие элементы Vue отвечают за разметку и взаимодействие. Прикладные компоненты получают типизированные данные и отправляют события. Страница каталога владеет локальными сценариями, настройками оформления и сбросом.

**Tech Stack:** Nuxt 4, Vue 3, TypeScript, Tailwind CSS 4, нативный CSS, Nuxt Icon + Iconify Heroicons, pnpm. Для проверок предлагаются Node test runner и Playwright Test на Chromium.

**Spec:** [Утверждённая спецификация](../specs/2026-12-25-redmine-ui-kit-design.md) · [134 варианта и их задачи](./2026-12-25-redmine-ui-kit-coverage.csv) · [Penpot, Page 1](https://design.penpot.app/?screen=workspace&team-id=edf432ae-c0b3-810a-8009-23c4c4826fe5&file-id=285fe7e4-4e4d-803f-8009-23d35cec9831&page-id=081a3da8-140a-8090-8009-23d1bc3dd301)

## Global Constraints

- Читать вместе со спецификацией. Исходная точка `9633429` и утверждённая спецификация на диске. Одна библиотека в этом репозитории. Без Reka UI, готовых UI-библиотек, Storybook и отдельного пакета.
- Ориентиры 01–06 и R1–R3. Размеры, эффекты и интервалы брать у компонентов Penpot, радиусы из Foundations. Исключить архивы, эксперименты и раздел Icon. Сначала искать `heroicons:` локально через `@nuxt/icon`.
- Только тёмная тема. На `html` при SSR выставить `data-theme="dark"`, `data-rounded="false"`, `data-glare="true"`. Переменные наследуются диалогами. Без системной и светлой темы в интерфейсе.
- Стандартные радиусы метки, поля, кнопки, карточки, панели и диалога — 8, 10, 12, 16, 20 и 22 px. В Rounded для однострочных контролов — половина высоты, для комментария 16 px, для диалога 22 px. Без поправок по экземплярам.
- Desktop-first. `max-width` включительно, 3xl/2xl/xl/lg/md/sm/xs = 100/96/80/64/48/40/23 rem. Мобильная компоновка с `md`. Сверять 1440 и 390 px.
- Сначала `<template>`, затем `<script setup lang="ts">`. Внутри скрипта первая и последняя строки пустые. Для стилей отдельные CSS-файлы, нативная вложенность в `@layer components`, переопределение утилитами. Только значения динамических размеров и эффектов через inline-переменные.
- Все надписи и примеры по-русски, с именами компонентов. Рядом с образцами состояний — живое управление и наблюдаемый результат. Псевдосостояния в образцах фиксировать селектором контейнера каталога, без публичных props для имитации.
- Мышь, клавиатура и касание. Видимый фокус, подписи действий, блокировка disabled, `prefers-reduced-motion`. Все действия локальны. Без запросов в Redmine, AI и Git, передачи файлов и изменения дизайна.
- Только память страницы. Обновление или сброс очищает примеры. Смена оформления сохраняет ввод и фокус. Дата `YYYY-MM-DD` → `ДД.ММ.ГГГГ`, длительность в целых минутах, таймер в секундах.

## Review Focus

1. При остановке и быстром двойном сохранении таймера время начисляется один раз. Отмена сохраняет секунды (15).
2. Escape во вложенном списке закрывает только список, следующий Escape возвращает фокус из диалога (9).
3. Високосная дата остаётся тем же календарным днём по обе стороны UTC (10).
4. При смене скругления в заполненном поле сохраняются значение, фокус и выделение (6).
5. Порядок классов после форматирования не меняет выигравшее правило на границе двух ширин (2).

---

## Карта работ и файлов

| Задачи | Проверяемый результат | Зависимости |
|---|---|---|
| 1–3 | Форматер, адаптивность, индикатор, SSR и первая секция каталога | Исходный проект с установленными зависимостями |
| 4–7 | Эффекты, кнопки, выбор, ввод, прогресс | 1–3 |
| 8–10 | Выбор из списка, доступный диалог, календарь | 4–6 |
| 11–13 | Поля задачи, комментарии, наблюдатели, навигация и список | 4–10 |
| 14–16 | Учёт времени и общие действия задачи | 4–13 |
| 17–18 | Агент, изменения файлов и локальный чат | 4–10 и оболочка каталога |
| 19 | Сверка всей библиотеки и сборки | 1–18 |

- Конфигурация в корне. `app/app.vue` — общий каркас. `app/pages/ui-kit.vue` — владелец состояния. `app/components/kit/` — составляющие каталога. Реальные компоненты из `app/components/{ui,issue,time,navigation,chat}/` не импортируют каталог.
- Ниже пути в фигурных скобках перечисляют конкретные файлы. Для каждого нового оформленного SFC создать CSS в `app/assets/css/ui/` с именем компонента в kebab-case без префикса Ui, с префиксом домена для прикладных компонентов. Например, `ui/BaseModal.vue` → `base-modal.css`, `issue/Card.vue` → `issue-card.css`. Импортировать через `app/assets/css/main.css`. Для всех примеров использовать отдельный `app/assets/css/catalog.css`.
- В каждой задаче с примером подключать его в указанную секцию `app/pages/ui-kit.vue`. CSV фиксирует `task`, адрес секции, `data-testid` контейнера примера, `data-rounded`, путь, имя и идентификатор записи Penpot. CSV служит картой для проверки, не загружается приложением.
- В интерфейсах `model:T` означает стандартный `v-model`, `event(payload)` — событие Vue. Остальные именованные аргументы — props. Встречающиеся в тестах идентификаторы принадлежат примерам или передаются через атрибуты. Обозначение `t(id)` означает `page.getByTestId(id)`. Для узлов внутри примера привязывать локаторы к его контейнеру из CSV, если имена повторяются. Исключить служебные копии из матриц через `inert`.
- Для новой функциональности сначала создать тест и воспроизвести указанное падение, затем писать реализацию. Для браузерных тестов применять `test` и `expect` из `@playwright/test`. Для задач 4–18 открывать `/ui-kit` в `beforeEach`. Часы и слушатели сети устанавливать до навигации. Приведены имена тестов и ключевые проверки внутри них. Для проверок чистых функций использовать тот же runner без страницы.
- **Git.** Оставлять изменения в рабочем дереве. Не добавлять файлы в индекс и не создавать коммиты без отдельной прямой команды пользователя. Это правило действует для всех исполнителей и имеет приоритет над шагами автоматического коммита в навыках.

### Task 1. Форматер и безопасная проверка

**Файлы.** Создать `format-client.mjs`. Изменить `package.json`, `pnpm-lock.yaml`. Тест — `tests/format.test.mjs`.

**Вход.** `.editorconfig`, `app/assets/css/main.css` и список путей из CLI.

**Результат.** `pnpm format [paths…]` и `pnpm format:check [paths…]`, коды 0 для чистого результата, 1 для расхождения.

- [ ] В `tests/format.test.mjs` определить `run(check:boolean, text:string)` через временный `.vue` и `spawnSync(process.execPath, args)`, возвращать статус и содержимое.
- [ ] Написать тест `format preserves literals` с проверками

```ts
const before = '<template><i id="x" class="p-2 flex" /></template>\n<script setup>\nconst s = ",]"\nconst a = [1,]\n</script>\n'
assert.equal(run(true, before).status, 1)
assert.equal(run(true, before).text, before)
const after = run(false, before).text
assert.ok(after.includes('class="flex p-2" id="x"'))
assert.ok(after.includes('",]"') && after.includes('[1]'))
assert.equal(run(true, after).status, 0)
assert.equal(run(false, after).text, after)
```

- [ ] Запустить `node --test tests/format.test.mjs`. Ожидается падение — отсутствует CLI или файл остался без сортировки.
- [ ] Проверить табуляцию, многострочный литерал и пропуск `node_modules`, `.nuxt`, `.output`, `dist`, `.git`. Вызов проверки не должен записывать файл.
- [ ] Добавить devDependencies `prettier`, `prettier-plugin-tailwindcss`, `prettier-plugin-organize-attributes`, `@vue/compiler-sfc`, `@vue/compiler-dom`, `typescript` и команды `format` → `node format-client.mjs`, `format:check` → `node format-client.mjs --check`. Согласовать версии компиляторов с Vue.
- [ ] Перенести логику сортировки по Vue preset и статическим классам. В `format-client.mjs` разбирать SFC и JS/TS, изменять только безопасные диапазоны исходника. Учитывать синтаксически значимые запятые, строки, шаблоны и комментарии. Обходить Vue, TS, JS, MJS, CJS от корня или заданных путей. CSS не форматировать.
- [ ] Проверить `pnpm format:check` на всём проекте. Если есть расхождения, запустить `pnpm format` только для названных исходников и просмотреть их diff.
- [ ] Повторить `node --test tests/format.test.mjs` и `pnpm format:check`. Ожидается код 0.

### Task 2. Desktop-first и индикатор ширины

**Файлы.** Создать `app/assets/css/breakpoints.css`, `app/components/dev/ScreenSize.vue`, `app/assets/css/ui/screen-size.css`, `playwright.config.ts`. Изменить `app/app.vue`, `package.json`, `pnpm-lock.yaml`, `.gitignore`, `format-client.mjs`, `app/assets/css/main.css`. Тест — `tests/kit/breakpoints.spec.ts`.

**Вход.** CLI задачи 1, Tailwind 4.

**Результат.** `DevScreenSize()` без props. `pnpm exec playwright test` поднимает dev-сервер, `KIT_PROD=1` — собранный сервер.

- [ ] Добавить `@playwright/test` в devDependencies, выполнить `pnpm exec playwright install chromium`. В конфиге использовать `testDir: './tests/kit'`, `baseURL` и `webServer.url` = `http://127.0.0.1:43921`. Через `webServer.command` запускать `pnpm dev --host 127.0.0.1 --port 43921` или `node .output/server/index.mjs` с `HOST=127.0.0.1 PORT=43921` при `KIT_PROD=1`. В режиме production пропускать только `breakpoints.spec.ts` через `testIgnore`. Исключить `test-results` и `playwright-report` из Git и обхода в `format-client.mjs`.
- [ ] Перед циклом открыть `/`. В тесте собрать стили пробы через `compile` из `tailwindcss` с содержимым `breakpoints.css` и `@tailwind utilities`. Передать `build` строки `[--screen-index:0]`, `3xl:[--screen-index:1]` и остальные варианты по порядку до `xs:[--screen-index:7]`. Через `page.addStyleTag` добавить результат. После появления индикатора назначить ему эти классы. Проверить классы также после вызова форматера на временном шаблоне и в обратном порядке, затем проверить `page.emulateMedia({media:'print'})` и `await expect(page.getByTestId('screen')).toBeHidden()`.
- [ ] Написать тест `desktop boundaries` с проверками

```ts
const limits = [1600,1536,1280,1024,768,640,368]
const labels = ['base','3xl','2xl','xl','lg','md','sm','xs']
for (const n of limits) for (const width of [n-1,n,n+1]) {
  await page.setViewportSize({width,height:800})
  const i = limits.filter(x => width <= x).length
  await expect(page.locator('[data-testid=screen] span:visible')).toHaveText([labels[i]])
  await expect(page.getByTestId('screen')).toHaveCSS('--screen-index', String(i))
}
```

- [ ] Запустить `pnpm exec playwright test tests/kit/breakpoints.spec.ts`. Ожидается падение — индикатор отсутствует или порядок классов неверен.
- [ ] В `breakpoints.css` убрать встроенные варианты `--breakpoint-*: initial`, объявить `@custom-variant` с `max-width` от 100rem к 23rem. Проверить порядок правил сборки. Избегать подмены ширин контейнеров.
- [ ] Подключить в `<DevOnly>` один `DevScreenSize` с `Teleport` в body, aria-hidden и pointer-events none. Плашка снизу слева, светлый моноширинный текст, при печати скрыта. Метки переключать классами Tailwind.
- [ ] Повторить `pnpm exec playwright test tests/kit/breakpoints.spec.ts`. Ожидается прохождение всех проверок.

### Task 3. Маршруты, тёмная тема и основа каталога

**Файлы.** Создать `app/pages/{index,ui-kit}.vue`, `app/components/kit/Foundations.vue`, `app/assets/css/{fonts,theme,catalog}.css`. Изменить `app/app.vue`, `app/assets/css/main.css`, `nuxt.config.ts`. Удалить `app/assets/css/ui.scss`. Тест — `tests/kit/catalog.spec.ts`.

**Вход.** Брейкпоинты задачи 2, имеющиеся четыре Inter WOFF2 и серверный preload.

**Результат.** `KitFoundations()`, `reset():void`, `rounded:Ref<boolean>`, `glare:Ref<boolean>`, `revision:Ref<number>` на странице.

- [ ] Написать тест `catalog SSR defaults` с проверками

```ts
await page.goto('/')
await expect(page.locator('body')).toContainText('Hello world')
await page.goto('/ui-kit#forms')
await expect(page.locator('nav[aria-label=Разделы] a[href^="#"]')).toHaveCount(6)
await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
await expect(page.locator('link[as=font]')).toHaveCount(1)
await expect(page.locator('link[as=font]')).toHaveAttribute('href',/inter-latin-normal/)
await expect(page.locator('[data-swatch]')).toHaveCount(18)
await expect(page.locator('[data-type]')).toHaveCount(12)
```

- [ ] Запустить `pnpm exec playwright test tests/kit/catalog.spec.ts`. Ожидается падение — нет маршрута или образцов.
- [ ] Оставить `useHead` с preload на сервере. Через `NuxtPage` отдать прежнее Hello world на `/`. Добавить `/ui-kit` с заголовком и шестью якорями `foundations`, `controls`, `issues`, `forms`, `time`, `chat`. С `md` сворачивать оглавление и перестраивать таблицы примеров. Задать оглавлению `aria-label="Разделы"`.
- [ ] Перенести четыре `@font-face` без изменения диапазонов и `block`. В `theme.css` перенести все 18 цветов, 12 стилей Inter, шаг 4–32 px и шесть радиусов из таблиц спецификации. Связать с Tailwind через `@theme inline`. Проверить вычисленные `--accent-primary` = `#D4B9F5` и `--text-primary` = `#F5F5F9`.
- [ ] Показать образцы в `KitFoundations`. Использовать реактивный `useHead` для атрибутов html с исходными значениями из ограничений. Добавить «Круглые элементы», «Блик по краю», «Сбросить». Только reset увеличивает `revision` у общего контейнера примеров, настройки отдельно. Не хранить состояние на уровне модуля. Обозначить контролы `rounded`, `glare`, `reset`.
- [ ] Повторить `pnpm exec playwright test tests/kit/catalog.spec.ts`. Ожидается прохождение всех проверок.

### Task 4. Блики и матрица кнопок

**Файлы.** Создать `app/components/ui/{Glass,Clickable,Button}.vue`, `app/components/kit/Buttons.vue`. Изменить `package.json`, `pnpm-lock.yaml`, `nuxt.config.ts`. Изменить `app/components/kit/Foundations.vue`. Тест — `tests/kit/buttons.spec.ts`.

**Вход.** `rounded`, `glare` через CSS, `#controls` и `#foundations`.

**Результат.** `UiGlass(angle?:number,intensity?:number)`, `UiClickable(href?:string,disabled?:boolean,type?:'button'|'submit'|'reset')`, `UiButton` с теми же props и `variant?:'primary'|'secondary'|'accent'|'danger'|'text'`, `icon?:string`, слотом default и `click(MouseEvent)`.

- [ ] Написать тест `buttons respect disabled and radius` с проверками

```ts
await expect(t('buttons').locator('[data-sample]')).toHaveCount(15)
await expect(t('save')).toHaveAttribute('type','button')
await expect(t('save')).toHaveCSS('border-top-left-radius','12px')
await t('rounded').click()
await expect(t('save')).toHaveCSS('border-top-left-radius','20px')
await expect(t('save')).toHaveCSS('height','40px')
await expect(t('blocked-link')).not.toHaveAttribute('href',/.+/)
await t('blocked-link').evaluate(el => (el as HTMLElement).click())
await expect(t('click-count')).toHaveText('0')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/buttons.spec.ts`. Ожидается падение — нет матрицы или действия заблокированной ссылки срабатывают.
- [ ] Подключить локальный `@iconify-json/heroicons` и имена `heroicons:`. В `Glass.vue` и `glass.css` задать маску рамки, радиус наследуется, угол по умолчанию 20°, интенсивность 1. Отключение эффекта сохраняет границу. Добавить регуляторы в `Foundations.vue`.
- [ ] Собрать `Clickable` с нативной кнопкой или ссылкой, сжатием при нажатии и плавным возвратом. У отключённой ссылки убрать переход и запретить событие. Применить в `Button`. Показать матрицу 5 × 3 Default/Hover/Disabled, живые кнопку и ссылку, доступное имя у кнопки с иконкой. Для уменьшенного движения отключить переходы.
- [ ] Повторить `pnpm exec playwright test tests/kit/buttons.spec.ts`. Ожидается прохождение всех проверок.

### Task 5. Переключатели и чекбоксы

**Файлы.** Создать `app/components/ui/{Switch,Checkbox}.vue`, `app/components/kit/Selection.vue`. Тест — `tests/kit/selection.spec.ts`.

**Вход.** `UiGlass`, глобальные refs страницы, `#controls`.

**Результат.** `UiSwitch` и `UiCheckbox` с `model:boolean`, `disabled?:boolean`, слотом подписи. `KitSelection()`.

- [ ] Написать тест `keyboard toggles history` с проверками

```ts
await t('hide-changes').press('Space')
await expect(t('history').getByRole('listitem')).toHaveCount(1)
await expect(t('history')).toContainText('Комментарий')
await t('glare').click()
await expect(page.locator('html')).toHaveAttribute('data-glare','false')
await t('reset').click()
await expect(t('history').getByRole('listitem')).toHaveCount(2)
await expect(t('locked-check')).toBeDisabled()
```

- [ ] Запустить `pnpm exec playwright test tests/kit/selection.spec.ts`. Ожидается падение — нет доступного переключателя.
- [ ] Использовать фокусируемый нативный checkbox, `role=switch` только для переключателя. Анимировать ход и растяжение ползунка. Передавать внешние атрибуты на input. В секции показать оба положения и блокировку обоих элементов.
- [ ] Заменить временные контролы страницы на `UiSwitch` (`rounded`, `glare`) и `UiButton` (`reset`). В `KitSelection` переключать «Скрыть изменения» на примере из комментария и записи об изменении.
- [ ] Повторить `pnpm exec playwright test tests/kit/selection.spec.ts`. Ожидается прохождение всех проверок.

### Task 6. Поля, ошибки и изменение высоты

**Файлы.** Создать `app/components/ui/{Label,Input,Textarea,ValidationError,HeightAnimation}.vue`, `app/components/kit/Fields.vue`. Тест — `tests/kit/fields.spec.ts`.

**Вход.** `UiGlass`, `#forms`, глобальные настройки.

**Результат.** `UiInput` и `UiTextarea` с `model:string`, `label:string`, `error?:string`, слотами `before`, `after`. `UiLabel(for:string)`, `UiValidationError(id:string,error?:string)`, `UiHeightAnimation(duration?:number)` со слотом.

- [ ] Написать тест `retain selection while rounding` с проверками

```ts
await t('subject').fill('Задача')
await t('subject').focus()
await t('subject').selectText()
await t('rounded').evaluate(el => (el as HTMLElement).click())
await expect(t('subject')).toBeFocused()
await expect(t('subject')).toHaveValue('Задача')
await expect(t('subject')).toHaveJSProperty('selectionStart',0)
await expect(t('subject')).toHaveJSProperty('selectionEnd',6)
await expect(t('field-frame')).toHaveCSS('border-radius','21px')
await expect(t('subject-error')).toHaveAttribute('aria-invalid','true')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/fields.spec.ts`. Ожидается падение — отсутствуют поля и обработка ошибок.
- [ ] Связать label, control и ошибку через `useId`, `for` и `aria-describedby`. Перенести attrs на нативный контрол. Добавить образцы Empty/Filled/Focused/Error и редактируемое поле высотой 42 px.
- [ ] В `HeightAnimation` наблюдать внутренний блок через ResizeObserver, изменять высоту обёртки за 250 мс после первого измерения. При размонтировании отключить наблюдение. Добавить в пример многострочный текст, кнопки добавления и удаления строк, вывод ошибки.
- [ ] Проверить увеличение и возврат `boundingBox().height` после переноса и удаления строк, при `reducedMotion:'reduce'` ожидать `transition-duration: 0s`. Проверить радиус комментария 16 px в Rounded.
- [ ] Повторить `pnpm exec playwright test tests/kit/fields.spec.ts`. Ожидается прохождение всех проверок.

### Task 7. Прогресс и ожидание

**Файлы.** Создать `app/components/ui/{ProgressLinear,CircularProgress,Spinner}.vue`, `app/components/kit/Progress.vue`. Тест — `tests/kit/progress.spec.ts`.

**Вход.** `#foundations`, настройки движения.

**Результат.** `UiProgressLinear(value:number,label:string)` и `UiCircularProgress` с тем же API, `UiSpinner(label:string)`.

- [ ] Написать тест `accessible progress` с проверками

```ts
for (const n of [0,50,100]) {
  await t('progress-value').fill(String(n))
  for (const id of ['linear','circular']) await expect(t(id)).toHaveAttribute('aria-valuenow',String(n))
}
await expect(t('spinner')).toHaveAccessibleName('Загрузка')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/progress.spec.ts`. Ожидается падение — нет доступных индикаторов.
- [ ] Ограничить число диапазоном 0–100, использовать `role=progressbar`, у спиннера `role=status`.
- [ ] Показать числовой ввод, два определённых индикатора и один неопределённый. Отключать анимацию при уменьшенном движении.
- [ ] Повторить `pnpm exec playwright test tests/kit/progress.spec.ts`. Ожидается прохождение всех проверок.

### Task 8. Список с поиском и сбросом

**Файлы.** Создать `app/components/ui/Select.vue`, `app/types/ui.ts`, `app/components/kit/SelectExample.vue`. Тест — `tests/kit/select.spec.ts`.

**Вход.** `UiInput`, `UiButton`, `#forms`.

**Результат.** `Option = {id:string,label:string,disabled?:boolean}`. `UiSelect(model:string|null, options:Option[], label:string, searchable?:boolean, clearable?:boolean)` со слотом `option({option:Option})`.

- [ ] Написать тест `skip disabled option` с проверками

```ts
await t('choice').press('Enter')
await page.keyboard.press('ArrowDown')
await page.keyboard.press('Enter')
await expect(t('choice')).toContainText('Третий')
await t('choice-clear').click()
await expect(t('choice')).toHaveAttribute('aria-expanded','false')
await expect(t('choice-value')).toHaveText('Не выбрано')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/select.spec.ts`. Ожидается падение — список не открывается.
- [ ] В `KitSelectExample` выбрать первый из трёх пунктов, второй отключить. В `UiSelect` связать combobox и listbox, отмечать выбранный и активный пункт отдельно. Поддержать поиск, пустой результат, стрелки, Enter, Escape и клик снаружи.
- [ ] Удерживать список в видимой области и в дереве открытого диалога. При Escape закрыть список, отменить нативное закрытие диалога и вернуть фокус на вызвавший контрол.
- [ ] Повторить `pnpm exec playwright test tests/kit/select.spec.ts`. Ожидается прохождение всех проверок.

### Task 9. Модальное окно и вложенный фокус

**Файлы.** Создать `app/components/ui/{BaseModal,Modal}.vue`, `app/components/kit/ModalExample.vue`. Тест — `tests/kit/modal.spec.ts`.

**Вход.** `UiSelect`, `UiButton`, `#forms`.

**Результат.** `UiBaseModal(model:boolean,labelledby:string)` на `<dialog>`, `UiModal(model:boolean,title:string)` со слотами default и footer. Закрытие меняет только модель.

- [ ] Написать тест `escape closes one layer` с проверками

```ts
await t('open-modal').click()
await t('modal-select').press('Enter')
await page.keyboard.press('Escape')
await expect(t('modal-select')).toBeFocused()
await expect(page.getByRole('dialog')).toBeVisible()
await page.keyboard.press('Escape')
await expect(t('open-modal')).toBeFocused()
await expect(page.getByRole('dialog')).toHaveCount(0)
```

- [ ] Запустить `pnpm exec playwright test tests/kit/modal.spec.ts`. Ожидается падение — нет диалога или Escape закрывает два уровня.
- [ ] В `BaseModal` синхронизировать `showModal()`, `cancel`, `close` и модель после mount, снимать блокировку при удалении. В `Modal` добавить заголовок, кнопку закрытия, область прокрутки, радиус 22 px и футер.
- [ ] В живом примере разместить `UiSelect`. Проверить Tab и Shift+Tab внутри диалога, изменение `data-rounded` через программную активацию переключателя и сброс при открытом окне. После закрытия удалять диалог из DOM.
- [ ] Повторить `pnpm exec playwright test tests/kit/modal.spec.ts`. Ожидается прохождение всех проверок.

### Task 10. Выбор календарной даты

**Файлы.** Создать `app/components/ui/DatePicker.vue`, `app/utils/calendar.ts`, `app/components/kit/Calendar.vue`. Тест — `tests/kit/calendar.spec.ts`.

**Вход.** `UiButton`, `UiInput`, `#forms`.

**Результат.** `UiDatePicker(model:string|null,label:string)`, `formatDate(iso:string):string`, `monthCells(year:number,month:number):(string|null)[]`, месяц 1–12, неделя с понедельника.

- [ ] Написать тест `leap day survives timezones` с проверками

```ts
for (const timezoneId of ['America/Los_Angeles','Pacific/Kiritimati']) {
  const p = await browser.newPage({ timezoneId, baseURL: testInfo.project.use.baseURL })
  await p.goto('/ui-kit#forms')
  await p.getByTestId('date').click()
  await p.getByTestId('next-month').click()
  await p.getByTestId('2024-02-29').click()
  await expect(p.getByTestId('date')).toHaveValue('29.02.2024')
  await p.getByTestId('date-clear').click()
  await expect(p.getByTestId('date')).toHaveValue('')
  await p.close()
}
```

- [ ] Запустить `pnpm exec playwright test tests/kit/calendar.spec.ts`. Ожидается падение — нет календаря или день смещён.
- [ ] Задать примеру `2024-01-31`. В тесте получить `browser` и `testInfo` из Playwright. В `calendar.ts` считать дни по календарным частям, для вычисления сетки применять UTC последовательно.
- [ ] Сделать выбор и очистку, переходы по месяцам и стрелкам, Enter и Escape. После выбора вернуть фокус в поле. Проверить неполный февраль 2025, переход декабрь → январь и закрытие календаря внутри модального окна.
- [ ] Повторить `pnpm exec playwright test tests/kit/calendar.spec.ts`. Ожидается прохождение всех проверок.

### Task 11. Статусы, фильтры и поля задачи

**Файлы.** Создать `app/types/issue.ts`, `app/utils/assignees.ts`, `app/components/issue/{StatusBadge,PriorityBadge,Filters,Fields,AssigneeSelect,StatusSelect}.vue`, `app/components/kit/{Badges,Filters,IssueFields}.vue`. Тест — `tests/kit/issue-fields.spec.ts`.

**Вход.** `Option`, `UiSelect`, `UiInput`, `#controls` и `#forms`.

**Результат.** `Status = 'New'|'InProgress'|'InReview'|'Resolved'`, `Priority = 'Low'|'Normal'|'High'|'Urgent'`, `Issue = {id:string,title:string,project:string,author:Option,assignee:Option|null,status:Status,priority:Priority,progress:number,parent:string,due:string,updated:string}`. `IssueFields(model:Issue,people:Option[])`, `IssueStatusSelect(model:Status)`, `IssueAssigneeSelect(model:string|null,people:Option[])`.

- [ ] Написать тест `assignee deduplication` с проверками

```ts
await t('assignee').click()
await expect(t('issue-fields').getByRole('option')).toHaveText(['Я','Автор','Мария','Иван'])
await t('assignee-search').fill('мар')
await expect(t('issue-fields').getByRole('option')).toHaveText(['Мария'])
await t('assignee-search').fill('Никого')
await expect(t('empty-options')).toBeVisible()
```

- [ ] Запустить `pnpm exec playwright test tests/kit/issue-fields.spec.ts`. Ожидается падение — нет сгруппированного списка.
- [ ] В `assignees.ts` реализовать `orderPeople(me:Option,author:Option,participants:Option[],others:Option[]):Option[]` с сохранением первого id. В тесте повторить автора среди участников и Марию в общей группе. Использовать `UiSelect` для обоих меню.
- [ ] Собрать `IssueStatusBadge(status:Status)` и `IssuePriorityBadge(priority:Priority)` с русским текстом для каждого значения. В `IssueFields` добавить родителя и прогресс 0–100, возвращать копию задачи.
- [ ] В `IssueFilters(model:Record<'project'|'author'|'activity',string|null>,options:Record<'project'|'author'|'activity',Option[]>)` показать активный, обычный и сброшенный фильтры. Проверить по одному выбору и очистке на каждый ключ. На странице показать группы `badges`, `filters`, `issue-fields`.
- [ ] Повторить `pnpm exec playwright test tests/kit/issue-fields.spec.ts`. Ожидается прохождение всех проверок.

### Task 12. Комментарии и наблюдатели

**Файлы.** Создать `app/components/issue/{CommentDialog,AttachmentItem,Watchers}.vue`, `app/components/kit/{Comment,Watchers}.vue`. Расширить `app/types/issue.ts`. Тест — `tests/kit/comment.spec.ts`.

**Вход.** `Issue`, `Option`, `UiModal`, `UiTextarea`, `UiCheckbox`, `UiSelect`.

**Результат.** `Note = {text:string,private:boolean,attachment:string|null}`. `IssueCommentDialog(model:boolean,issue:Issue)` с `save(Note)`. `IssueAttachmentItem(name:string,bytes:number)` с `remove()`. `IssueWatchers(model:string[],people:Option[])`.

- [ ] Написать тест `comment changes only on submit` с проверками

```ts
await t('add-comment').click()
await t('comment-text').fill('   ')
await t('submit-comment').click()
await expect(t('comment-text')).toHaveAttribute('aria-invalid','true')
await t('comment-text').fill('Готово')
await t('private').check()
await t('remove-file').click()
await t('submit-comment').click()
await expect(t('notes')).toContainText('Готово')
await expect(t('notes')).not.toContainText('api-response.png')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/comment.spec.ts`. Ожидается падение — отсутствует отправка в историю.
- [ ] В `KitComment` показать локальное вложение `api-response.png`, текст и приватность. Изменять черновик до сохранения. Отменить изменения при Escape и повторно открыть с чистым черновиком. Проверить, что отмена не меняет длину истории.
- [ ] В `KitWatchers` показать полное и короткое имя. Добавлять уникальные id и удалять выбранного наблюдателя. Проверить возврат исходного списка после добавления и удаления одного человека.
- [ ] Повторить `pnpm exec playwright test tests/kit/comment.spec.ts`. Ожидается прохождение всех проверок.

### Task 13. Навигация, таблица и мобильные карточки

**Файлы.** Создать `app/components/navigation/{MainNav,IssueTabs}.vue`, `app/components/issue/{Table,Card,SubtaskCard}.vue`, `app/components/kit/{Navigation,IssueList}.vue`, `app/kit/issues.ts`. Тест — `tests/kit/issues.spec.ts`.

**Вход.** `Issue`, `Option`, `IssueStatusBadge`, `formatDate`, `#issues`.

**Результат.** `NavigationMainNav(model:string,items:Option[])`, `NavigationIssueTabs(model:string,items:(Option & {count?:number})[])`, `IssueTable(items:Issue[])`, `IssueCard(issue:Issue)`, `IssueSubtaskCard(issue:Issue)`, `createIssues():Issue[]` в `app/kit/issues.ts`.

- [ ] Написать тест `same issue on both layouts` с проверками

```ts
await page.setViewportSize({width:1440,height:900})
await expect(t('row-1842')).toHaveCSS('height','68px')
await t('tab-details').press('ArrowRight')
await expect(t('tab-subtasks')).toHaveAttribute('aria-selected','true')
await page.setViewportSize({width:390,height:844})
await expect(t('row-1842')).toBeHidden()
await expect(t('card-1842')).toContainText('Исправить авторизацию через API')
expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
```

- [ ] Запустить `pnpm exec playwright test tests/kit/issues.spec.ts`. Ожидается падение — нет таблицы или карточек.
- [ ] Сделать навигацию с активным разделом и событием `navigate(id:string)` для внешнего перехода. Добавить вкладки деталей, подзадач, связей и наблюдателей с подчёркиванием, счётчиками и сменой панели.
- [ ] Создать новые данные для каждого экземпляра. Вывести для #1842 и #1843 заголовок таблицы и строки по 68 px. На `md` использовать карточки с теми же данными, автопереносом и естественной высотой. В тест добавить длинный заголовок подзадачи и проверить доступность полного текста.
- [ ] Повторить `pnpm exec playwright test tests/kit/issues.spec.ts`. Ожидается прохождение всех проверок.

### Task 14. Длительность, быстрые записи и дневная цель

**Файлы.** Создать `app/types/time.ts`, `app/utils/time.ts`, `app/components/time/{DurationInput,QuickTimeEntry,DailyTarget,MissingTimeBanner,EntryCard}.vue`, `app/components/kit/Time.vue`. Тест — `tests/kit/daily.spec.ts`.

**Вход.** `Issue`, `UiInput`, `UiButton`, `UiProgressLinear`, `#time`.

**Результат.** `Entry = {id:string,issueId:string,date:string,minutes:number,activity:string,comment:string}`, `Draft = Omit<Entry,'id'>`. `TimeDurationInput(model:number|null)`, `TimeQuickTimeEntry` с `add(minutes:number)`, `TimeDailyTarget(minutes:number,target:number)`, `TimeEntryCard(entry:Entry,issue:Pick<Issue,'title'|'project'>)`, `TimeMissingTimeBanner(minutes:number)` с `log()`.

- [ ] Написать тест `only saved minutes count` с проверками

```ts
await t('hours').pressSequentially('01')
await expect(t('minutes')).toBeFocused()
await t('minutes').fill('60')
await expect(t('quick-save')).toBeDisabled()
await expect(t('today')).toContainText('5:15')
for (const n of [15,30,60,60]) await t('plus-'+n).click()
await expect(t('today')).toContainText('8:00')
await expect(t('today')).toHaveAttribute('data-state','reached')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/daily.spec.ts`. Ожидается падение — нет подсчёта записей.
- [ ] В `time.ts` реализовать `duration(h:string,m:string):number|null` и `total(entries:Entry[],date:string):number`. Проверить `00:00` → null, `00:59` → 59, `01:60` → null. Сохранять незаконченные строки локально в полях. Переход к минутам после двух цифр часов.
- [ ] Реализовать `missing(entries:Entry[],workdays:string[],today:string,target:number):number` как сумму положительных дефицитов по уникальным рабочим дням до today. Проверить исключение выходных, сегодняшней даты и будущего. Пример за 23.12.2026 начинает с 315 из 480 минут, баннер за вчера с 30 минут. В `TimeEntryCard` передавать заголовок и проект через `issue:Pick<Issue,'title'|'project'>`. Показать карточки и достигнутую цель на обеих ширинах.
- [ ] В `app/components/kit/Time.vue` создать список записей, `save(draft:Draft):void` с новым id, примеры `quick` и `daily`. Быстрые интервалы и валидный ручной ввод сразу вызывают save для текущего дня. Не суммировать черновики.
- [ ] Повторить `pnpm exec playwright test tests/kit/daily.spec.ts`. Ожидается прохождение всех проверок.

### Task 15. Таймер и диалог трудозатрат

**Файлы.** Создать `app/components/time/{Timer,LogTimeDialog}.vue`, `app/composables/useTimer.ts`, `app/kit/time.ts`. Изменить `app/components/kit/Time.vue`. Тест — `tests/kit/timer.spec.ts`.

**Вход.** `Draft`, `Option`, `UiDatePicker`, `TimeDurationInput`, `UiSelect`, `UiModal`, `save(draft)`.

**Результат.** `useTimer(now?:()=>number)` возвращает `state:Ref<'Idle'|'Running'|'Paused'>`, `seconds:Ref<number>`, `start()`, `pause()`, `stop():number`, `reset()`. `TimeTimer(state:'Idle'|'Running'|'Paused',seconds:number)` испускает `start()`, `pause()`, `stop()`. `TimeLogTimeDialog(model:boolean,initial:Draft,issues:Option[])` испускает `save(Draft)`.

- [ ] Написать тест `timer cancellation and one save` с проверками

```ts
expect([0,1,59,60,61,89,90].map(roundMinutes)).toEqual([0,1,1,1,1,1,2])
await page.clock.install({time:new Date('2026-12-23T09:00:00Z')})
await page.clock.pauseAt(new Date('2026-12-23T09:00:01Z'))
await page.goto('/ui-kit#time')
await t('start').click()
await page.clock.fastForward(90500)
await t('stop').click()
await expect(t('log-minutes')).toHaveValue('02')
await page.keyboard.press('Escape')
await expect(t('timer')).toContainText('00:01:30')
await t('stop').click()
await t('log-minutes').fill('03')
await t('log-save').evaluate(el => {
  const button = el as HTMLButtonElement
  button.click()
  button.click()
})
await expect(t('today')).toContainText('5:18')
await expect(t('timer')).toContainText('00:00:00')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/timer.spec.ts`. Ожидается падение — нет переходов таймера или записано дважды.
- [ ] В тесте таймера заменить стандартный `beforeEach` на открытие после установки часов. В `useTimer` хранить накопленный интервал и время старта в мс. Пересчитывать по разнице времени, отдельно проверить паузу и возобновление без учёта паузы. Остановить тик на паузе, сбросе и при unmount. `stop` оставляет Paused и возвращает целые секунды.
- [ ] В `app/kit/time.ts` определить `roundMinutes(seconds:number):number` по проверкам и `emptyDraft(date:string,issueId?:string):Draft`. Передавать отдельный черновик с датой, длительностью, деятельностью и комментарием. При отсутствии контекста требовать выбор задачи. Нулевая длительность запрещает сохранение.
- [ ] Подключить `timer` и `time-dialog` в `KitTime`. Блокировать повторную отправку до следующего открытия, сбрасывать таймер только после успешной записи именно из таймера. Проверить, что ручная запись при работающем таймере не прерывает отсчёт.
- [ ] Повторить `pnpm exec playwright test tests/kit/timer.spec.ts`. Ожидается прохождение всех проверок.

### Task 16. Связанные действия задачи

**Файлы.** Создать `app/components/issue/Actions.vue`, `app/components/kit/Actions.vue`. Тест — `tests/kit/actions.spec.ts`.

**Вход.** `createIssues()`, `IssueStatusSelect`, `IssueAssigneeSelect`, `IssueCommentDialog`, `TimeLogTimeDialog`, `emptyDraft`, `UiButton`.

**Результат.** `IssueActions(model:Issue,people:Option[])` с `action('edit'|'more'|'log'|'comment')`. `KitActions()` владеет данными собственного примера.

- [ ] Написать тест `issue context reaches dialogs` с проверками

```ts
await t('actions').getByRole('button',{name:'Записать время'}).click()
await expect(page.getByRole('dialog')).toContainText('#1842')
await page.keyboard.press('Escape')
await t('actions').getByRole('button',{name:'Добавить комментарий'}).click()
await expect(page.getByRole('dialog')).toContainText('#1842')
await page.keyboard.press('Escape')
await expect(t('action-result')).toBeEmpty()
```

- [ ] Запустить `pnpm exec playwright test tests/kit/actions.spec.ts`. Ожидается падение — действия не открывают связанные диалоги.
- [ ] Собрать шесть действий из CSV в `#issues`. В обоих вариантах скругления задать блик 20°. Изменять статус и исполнителя через модель.
- [ ] Подставлять #1842 в оба диалога. Результаты отправки, редактирования и дополнительных действий показывать в `action-result` без переходов в приложение.
- [ ] Повторить `pnpm exec playwright test tests/kit/actions.spec.ts`. Ожидается прохождение всех проверок.

### Task 17. Состояния агента и локальное сравнение

**Файлы.** Создать `app/components/chat/{AgentPanel,AgentStatus,FileChange}.vue`, `app/types/chat.ts`, `app/components/kit/Agent.vue`. Тест — `tests/kit/agent.spec.ts`.

**Вход.** `UiSelect`, `UiProgressLinear`, `UiModal`, `UiButton`, `Option`, `#chat`.

**Результат.** `AgentState = 'Running'|'AwaitingInput'|'Complete'|'Error'`, `Change = {path:string,kind:'Added'|'Modified',added:number,removed:number,diff:string}`. `ChatAgentPanel(model:string,models:Option[],state:AgentState,steps:{label:string,time:string,done:boolean}[],changes:Change[])` с `compare()`, `ChatAgentStatus(state:AgentState)`, `ChatFileChange(change:Change)`.

- [ ] Написать тест `agent review is local` с проверками

```ts
await expect(t('agent').locator('[data-agent-state]')).toHaveCount(4)
await expect(t('agent')).toContainText('3 из 4')
await t('compare').click()
await expect(page.getByRole('dialog')).toContainText('src/api/session.ts')
await expect(page.getByRole('dialog')).toContainText('+24')
await expect(page.getByRole('dialog')).toContainText('−7')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/agent.spec.ts`. Ожидается падение — отсутствуют варианты агента.
- [ ] Показать выбор модели, метку AI, аватары 32 и 54 px, четыре статуса и журнал с временем. Для прогресса использовать 3 завершённых шага из 4 в примере.
- [ ] Вывести Added и Modified, открыть локальный diff как обычный текст. Кнопка сравнения не исполняет содержимое файлов.
- [ ] Повторить `pnpm exec playwright test tests/kit/agent.spec.ts`. Ожидается прохождение всех проверок.

### Task 18. Чат и подтверждение действия

**Файлы.** Создать `app/components/chat/{Message,Composer,ActionConfirmation}.vue`, `app/components/kit/Conversation.vue`. Тест — `tests/kit/conversation.spec.ts`.

**Вход.** `UiTextarea`, `UiButton`, `#chat`.

**Результат.** `ChatMessage(role:'user'|'agent',text:string,time:string)`, `ChatComposer(model:string)` с `send(text:string)`, `ChatActionConfirmation` с `decide('draft'|'dismiss')`.

- [ ] Написать тест `newlines and explicit confirmation` с проверками

```ts
await t('composer').fill('   ')
await t('composer').press('Enter')
await expect(t('messages')).toHaveCount(1)
await expect(t('messages').getByRole('listitem')).toHaveCount(2)
await t('composer').fill('Первая')
await t('composer').press('Shift+Enter')
await page.keyboard.insertText('Вторая')
await t('composer').press('Enter')
await expect(t('messages').getByRole('listitem')).toHaveCount(3)
await t('draft').click()
await expect(t('decision')).toHaveText('Черновик подтверждён')
```

- [ ] Запустить `pnpm exec playwright test tests/kit/conversation.spec.ts`. Ожидается падение — сообщение не добавляется или перенос отправляет его.
- [ ] Создать пример из двух сообщений. Enter и кнопка отправляют непустой текст один раз и очищают поле. Shift+Enter добавляет строку. Учитывать `event.isComposing`. Выводить пользовательский текст через интерполяцию Vue.
- [ ] Предложить создание черновика PR. Отобразить подтверждение либо отказ, исключить повторное действие. После сброса проверить отказ и исходное количество сообщений.
- [ ] Повторить `pnpm exec playwright test tests/kit/conversation.spec.ts`. Ожидается прохождение всех проверок.

### Task 19. Проверка каталога на девяти досках

**Файлы.** Создать `tests/kit/fixtures.ts` и `docs/superpowers/ui-kit-verification.md` с результатами. Исправления в файлах ответственных задач. Тест — `tests/kit/acceptance.spec.ts`.

**Вход.** Все маршруты, матрица CSV и контракты 1–18.

**Результат.** Проверенный dev и production, отчёт с привязкой к примерам и ширинам.

- [ ] Написать тест `production and full reset` с проверками

```ts
await page.goto('/ui-kit#time')
await t('rounded').click()
await t('glare').click()
await t('plus-30').click()
await expect(t('today')).toContainText('5:45')
await t('start').click()
await t('reset').click()
await expect(t('timer')).toContainText('00:00:00')
await expect(t('today')).toContainText('5:15')
await expect(page.locator('html')).toHaveAttribute('data-rounded','false')
await expect(page.locator('html')).toHaveAttribute('data-glare','true')
await expect(page.locator('link[as=font]')).toHaveCount(1)
if (process.env.KIT_PROD) await expect(t('screen')).toHaveCount(0)
await expect(page.locator('dialog[open]')).toHaveCount(0)
```

- [ ] Запустить `pnpm exec playwright test tests/kit/acceptance.spec.ts`. При падении исправить выявленную регрессию в задаче-владельце.
- [ ] Сверить 162 уникальные пары путь + имя из CSV. В отчёте указать для каждой группы задачу, пример, проверенные состояния и результат. В каждой строке с `rounded=true` включать переключатель перед проверкой.
- [ ] В `tests/kit/fixtures.ts` расширить `test` через автоматическую fixture, заменить импорт в браузерных тестах. До первого перехода подписаться на `pageerror`, предупреждения гидратации и запросы вне origin. В production проверить отсутствие ошибок и внешних запросов во всех сценариях, включая локальные иконки. Обновить страницу с изменёнными данными, проверить исходные значения и якорь.
- [ ] Пройти CSV по группам. На 1440 и 390 px проверить наличие примеров, подписи, внешний вид, клавиатуру и касания при четырёх комбинациях настроек. Снять скриншоты после `document.fonts.ready`. Сопоставить 01–06 и R1–R3 с Penpot, записать результат и найденные расхождения в отчёт. Для каждого дефекта сначала зафиксировать воспроизведение.
- [ ] Выполнить `pnpm format:check`, `node --test tests/format.test.mjs`, `pnpm exec playwright test`, `pnpm build`, затем `KIT_PROD=1 pnpm exec playwright test` с исключением dev-теста ширины в конфиге production. Все процессы завершаются кодом 0. Существующее предупреждение `css.devSourcemap` отметить отдельно. Проверить `git diff --check` и `git status --short`.
- [ ] После итоговой сборки повторить `pnpm exec playwright test tests/kit/acceptance.spec.ts`. Ожидается прохождение всех проверок.
