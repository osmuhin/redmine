# Интерфейс Redmine

Для входа по паролю нужна [настройка сервера](backend.md#вход-по-паролю). [Яндекс ID](backend.md#яндекс-id) подключается отдельно. Макеты задач доступны без входа. Правила работы с компонентами собраны в [app/AGENTS.md](../app/AGENTS.md).

| Адрес | Что можно проверить | Исходник |
| --- | --- | --- |
| `/` и `/login` | При действующей сессии `/` ведёт на `/tasks`. Форма `/login` доступна для повторного входа. При переходе из карточки `/login?issue=123` после входа возвращает на `/tasks/123`. Выход через [меню профиля](../app/components/workspace/ProfileButton.vue) | [index.vue](../app/pages/index.vue) |
| `/login/yandex/first-login` и `/profile/sign-in` | При первом входе можно пропустить привязку. В профиле доступны подключение и отключение. Через 15 минут после ручного ввода пароля или после автовхода форма запрашивает пароль Redmine. Отмена у Яндекса возвращает на исходный экран с номером задачи | [first-login.vue](../app/pages/login/yandex/first-login.vue) |
| `/login/yandex/link-account` | Привязка или повторное подтверждение аккаунта Redmine после возврата из Яндекса. Без действующего подтверждения открывается `/login` | [link-account.vue](../app/pages/login/yandex/link-account.vue) |
| `/tasks` | После входа — [реальные задачи и время](backend.md#мои-задачи-и-время-за-день). В обоих списках заголовок открывает карточку. У гостей — [примеры из макета](../app/data/tasks.ts) со ссылкой на #1842 | [index.vue](../app/pages/tasks/index.vue) |
| `/tasks/:id` | [Карточка Redmine](backend.md#карточка-задачи) позволяет менять статус и исполнителя при наличии прав. Гость видит макет на `/tasks/1842`, по другим номерам — предложение войти. После входа #1842 загружается из Redmine на общих основаниях | [Карточка](../app/pages/tasks/[id].vue) |
| `/ui-kit` | Работающие примеры элементов управления, форм и диалогов | [ui-kit.vue](../app/pages/ui-kit.vue) |

[Список задач](../app/pages/tasks/index.vue) ждёт проверки сессии. После входа «Обновить» запрашивает задачи и [время за сегодня](../app/components/workspace/Today.vue) независимо. Смена даты определяется по часам браузера. [Форматирование дат](../app/utils/taskPreview.ts) сохраняет календарный день срока завершения. До уточнения нормы у вошедших пользователей нет индикатора пропусков и плановых часов.

[usePasswordLogin](../app/composables/usePasswordLogin.ts) управляет полями и отправкой формы на обоих экранах ввода пароля. [useYandexAuth](../app/composables/useYandexAuth.ts) начинает вход или подключение и отображает результат возврата. Макеты задач, трудозатрат и профиля находятся в Penpot, файл «Redmine — Tasks / Liquid Glass». Данные в примерах UI-kit вымышлены.

## Где менять интерфейс

| Задача | С чего начать |
| --- | --- |
| Изменить все экраны входа | [AuthCard](../app/components/auth/Card.vue) отвечает за фон и контейнер, [AuthCredentials](../app/components/auth/Credentials.vue) за поля, [AuthYandexButton](../app/components/auth/YandexButton.vue) за кнопку Яндекса. |
| Изменить «Мои задачи» | [TasksTable](../app/components/tasks/Table.vue) отображает оба списка. В [WorkspaceHeader](../app/components/workspace/Header.vue) находится шапка, в [ProfileButton](../app/components/workspace/ProfileButton.vue) — кнопка профиля. |
| Изменить карточку | [TasksSummary](../app/components/tasks/Summary.vue) показывает параметры и прогресс, [TasksStatusSelect](../app/components/tasks/StatusSelect.vue) меняет статус без перезагрузки карточки, [TasksAssigneeSelect](../app/components/tasks/AssigneeSelect.vue) ищет исполнителей по имени и сохраняет назначение, [TasksDetails](../app/components/tasks/Details.vue) — описание, файлы и вкладки со [связями](../app/components/tasks/Relations.vue). [TasksHistory](../app/components/tasks/History.vue) умеет скрывать изменения, сохраняя комментарии. Номер задачи открывает оригинал в Redmine. [Блок «О проекте»](../app/components/tasks/Project.vue) по умолчанию раскрыт. Браузер запоминает выбор для всех задач текущего пользователя в localStorage. У гостя отдельная настройка. |
| Добавить элемент управления | Реализации лежат в [ui/](../app/components/ui/), демонстрации в [kit/](../app/components/kit/). Подключи пример в шаблоне и в `sections` на [странице UI-kit](../app/pages/ui-kit.vue). |
| Собрать форму | [Пример с Yup и VeeValidate](../app/components/kit/Validation.vue) показывает `defineField`, передачу `v-model` и `v-bind`, обработку submit и сброс. [useAppForm](../app/composables/useAppForm.ts) начинает показывать ошибки после первой отправки. |
| Изменить поведение поля | [useFieldAttrs](../app/composables/ui/useFieldAttrs.ts) связывает поле с подсказкой и ошибкой. Логика выбора и дат живёт в [composables/ui/](../app/composables/ui/). |
| Разобраться с уведомлениями и диалогами | [app.vue](../app/app.vue) подключает провайдеры Reka UI и переносит уведомления в активный диалог. Порядок диалогов отслеживает [useModalStack](../app/composables/ui/useModalStack.ts). |

После «Параметров» блок [«Ресурсы проекта»](../app/components/tasks/ProjectResources.vue) показывает [данные из описания Redmine](../app/utils/projectResources.ts). Кнопки Figma, Sugar и CanapeCRM открывают ссылки в новой вкладке. Путь на файловом сервере занимает отдельную строку, его можно скопировать целиком. Поддерживаются сайт, тестовая площадка, тип клиента, CMS, файловый сервер и тип выкладки. Для ссылок используются подписи в начале строки или в первой ячейке таблицы Textile. Также распознаются подписи «Тип и версия CMS», «Папка на сервере», «Доступы в Sugar», «Проект в Canape CRM», «Особенности выкладки» и заголовки Textile вида «h2. Выкладка по гиту». Примеры форматов есть в [тестах](../tests/project-resources.test.mjs). Если подходящих данных нет, блок скрыт.

Для кнопки CanapeCRM берётся первая ссылка на карточку проекта. Сокращённая подпись «Проект в CRM» подходит только для домена `crm.canapecrm.ru`. Ссылки на сделки, клиентов, услуги и работы остаются в описании.

## Стили и иконки

- [main.css](../app/assets/css/main.css) подключает Tailwind 4, тему и общие стили полей, переключателей и всплывающих панелей. Цвета определены в [colors.css](../app/assets/css/theme/colors.css), радиусы — в [base.css](../app/assets/css/base.css). Порядок слоёв задан в [app.vue](../app/app.vue), чтобы при серверном рендеринге стили компонентов не перекрывали утилиты.
- В [breakpoints.css](../app/assets/css/theme/breakpoints.css) реальные границы задают `@custom-variant`. Значения `--breakpoint-*` управляют порядком генерации. Например, `grid-cols-2 sm:grid-cols-1` даёт одну колонку при ширине до 40rem. Для низких окон есть `compact-landscape`.
- Иконки подключаются через `@nuxt/icon`, например `<Icon name="heroicons:eye" />`. Локальные логотипы лежат в [icons/brand/](../app/assets/icons/brand/), пример — `brand:yandex`.

## Проверка формы

Для проверки формы открой `/ui-kit#validation`, отправь пустую форму, исправь значения и нажми «Сбросить». До следующей отправки ошибки снова должны быть скрыты.
