# Интерфейс Redmine

Для входа по паролю нужна [настройка сервера](backend.md#вход-по-паролю). Страницы Яндекс ID и макеты задач доступны без входа. Правила работы с компонентами собраны в [app/AGENTS.md](../app/AGENTS.md).

| Адрес | Что можно проверить | Исходник |
| --- | --- | --- |
| `/` и `/login` | Вход по паролю Redmine, ошибки, переход на `/tasks`. Выйти можно через [меню профиля](../app/components/workspace/ProfileButton.vue) | [index.vue](../app/pages/index.vue) |
| `/login/yandex/first-login` | Предложение подключить Яндекс ID или пропустить шаг | [first-login.vue](../app/pages/login/yandex/first-login.vue) |
| `/login/yandex/link-account` | Форма привязки существующего аккаунта Redmine и возврат ко входу | [link-account.vue](../app/pages/login/yandex/link-account.vue) |
| `/tasks` | После входа — [реальные задачи и время](backend.md#мои-задачи-и-время-за-день). У гостей — [примеры из макета](../app/data/tasks.ts) со ссылкой на карточку #1842. У реальных задач заголовки без ссылок | [index.vue](../app/pages/tasks/index.vue) |
| `/tasks/1842` | Демонстрационная карточка с описанием, подзадачами, связями и историей. Статус и исполнитель меняются локально до ухода со страницы. При заданном `REDMINE_URL` номер открывает задачу в Redmine. Учёт времени без обработчиков | [1842.vue](../app/pages/tasks/1842.vue) |
| `/ui-kit` | Работающие примеры элементов управления, форм и диалогов | [ui-kit.vue](../app/pages/ui-kit.vue) |

[Список задач](../app/pages/tasks/index.vue) ждёт проверки сессии. После входа «Обновить» запрашивает задачи и [время за сегодня](../app/components/workspace/Today.vue) независимо. Смена даты определяется по часам браузера. [Форматирование дат](../app/utils/taskPreview.ts) сохраняет календарный день срока завершения. До уточнения нормы у вошедших пользователей нет индикатора пропусков и плановых часов.

Пока страницы Яндекса открываются напрямую по URL. Макеты задач, трудозатрат и профиля находятся в Penpot, файл «Redmine — Tasks / Liquid Glass». Данные в примерах UI-kit вымышлены. По ним нельзя определять статусы, права и поля реального проекта.

## Где менять интерфейс

| Задача | С чего начать |
| --- | --- |
| Изменить все экраны входа | [AuthCard](../app/components/auth/Card.vue) отвечает за фон и контейнер, [AuthCredentials](../app/components/auth/Credentials.vue) за поля, [AuthYandexButton](../app/components/auth/YandexButton.vue) за кнопку Яндекса. |
| Изменить «Мои задачи» | [TasksTable](../app/components/tasks/Table.vue) отображает оба списка. В [WorkspaceHeader](../app/components/workspace/Header.vue) находится шапка, в [ProfileButton](../app/components/workspace/ProfileButton.vue) — кнопка профиля. |
| Добавить элемент управления | Реализации лежат в [ui/](../app/components/ui/), демонстрации в [kit/](../app/components/kit/). Подключи пример в шаблоне и в `sections` на [странице UI-kit](../app/pages/ui-kit.vue). |
| Собрать форму | [Пример с Yup и VeeValidate](../app/components/kit/Validation.vue) показывает `defineField`, передачу `v-model` и `v-bind`, обработку submit и сброс. [useAppForm](../app/composables/useAppForm.ts) начинает показывать ошибки после первой отправки. |
| Изменить поведение поля | [useFieldAttrs](../app/composables/ui/useFieldAttrs.ts) связывает поле с подсказкой и ошибкой. Логика выбора и дат живёт в [composables/ui/](../app/composables/ui/). |
| Разобраться с уведомлениями и диалогами | [app.vue](../app/app.vue) подключает провайдеры Reka UI и переносит уведомления в активный диалог. Порядок диалогов отслеживает [useModalStack](../app/composables/ui/useModalStack.ts). |

## Стили и иконки

- [main.css](../app/assets/css/main.css) подключает Tailwind 4, тему и общие стили полей, переключателей и всплывающих панелей. Цвета определены в [colors.css](../app/assets/css/theme/colors.css), радиусы — в [base.css](../app/assets/css/base.css). Порядок слоёв задан в [app.vue](../app/app.vue), чтобы при серверном рендеринге стили компонентов не перекрывали утилиты.
- В [breakpoints.css](../app/assets/css/theme/breakpoints.css) реальные границы задают `@custom-variant`. Значения `--breakpoint-*` управляют порядком генерации. Например, `grid-cols-2 sm:grid-cols-1` даёт одну колонку при ширине до 40rem. Для низких окон есть `compact-landscape`.
- Иконки подключаются через `@nuxt/icon`, например `<Icon name="heroicons:eye" />`. Локальные логотипы лежат в [icons/brand/](../app/assets/icons/brand/), пример — `brand:yandex`.

## Проверка формы

Для проверки формы открой `/ui-kit#validation`, отправь пустую форму, исправь значения и нажми «Сбросить». До следующей отправки ошибки снова должны быть скрыты.
