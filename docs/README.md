# Redmine · карта проекта

Проект даёт команде новый интерфейс к существующему Redmine и добавляет удобные способы работать с задачами и временем. Redmine старый, с локальными доработками. Обновить его нельзя. Проектируем интеграцию без доступа к серверу Redmine, через REST и [штатные веб-формы комментариев](backend.md#комментарии).

Сейчас можно открыть страницы входа, посмотреть «Мои задачи» и попробовать компоненты в UI-kit. При запуске сервер сам создаёт локальную базу SQLite и применяет миграции. Подключать Redmine или Яндекс ID для просмотра страниц не требуется. Кнопки входа пока не создают сессию.

- [AGENTS.md](../AGENTS.md) — короткие правила работы в репозитории.
- [Бэкенд](backend.md) — границы ответственности, запросы к Redmine, таймер и учёт времени.
- [Авторизация](auth.md) — вход по паролю, привязка Яндекс ID и восстановление веб-сессии.
- [Данные обёртки](storage.md) — путь к SQLite, порядок миграций и схема хранения личных настроек и сессий.

## Запуск

В рабочем окружении используются Node.js 24.19 и pnpm 12.30. Из корня проекта выполни команды ниже. При установке зависимостей скрипт `postinstall` сам запускает `nuxt prepare`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Открой адрес из терминала, обычно `http://localhost:3000`. В [nuxt.config.ts](../nuxt.config.ts) сервер разработки слушает `0.0.0.0`. Для запуска только на своей машине используй `pnpm dev --host 127.0.0.1`.

База по умолчанию лежит в `.data/redmine.sqlite`. Путь можно изменить через `SQLITE_PATH`. Чтобы подготовить базу отдельно от приложения, выполни `pnpm db:migrate`.

| Адрес | Что можно проверить | Исходник |
| --- | --- | --- |
| `/` и `/login` | Одна форма входа, видимость пароля, автозаполнение | [index.vue](../app/pages/index.vue) |
| `/login/yandex/first-login` | Предложение подключить Яндекс ID или пропустить шаг | [first-login.vue](../app/pages/login/yandex/first-login.vue) |
| `/login/yandex/link-account` | Форма привязки существующего аккаунта Redmine и возврат ко входу | [link-account.vue](../app/pages/login/yandex/link-account.vue) |
| `/tasks` | «Мои задачи» с [примерами из макета](../app/data/tasks.ts). Таблицы на десктопе и карточки на телефоне. Создание задач и учёт времени пока без обработчиков | [tasks.vue](../app/pages/tasks.vue) |
| `/ui-kit` | Работающие примеры элементов управления, форм и диалогов | [ui-kit.vue](../app/pages/ui-kit.vue) |

Пока страницы Яндекса открываются напрямую по URL. Макеты задач, трудозатрат и профиля находятся в Penpot, файл «Redmine — Tasks / Liquid Glass». Данные в примерах UI-kit вымышлены. По ним нельзя определять статусы, права и поля реального проекта.

## Где менять интерфейс

| Задача | С чего начать |
| --- | --- |
| Изменить все экраны входа | [AuthCard](../app/components/auth/Card.vue) отвечает за фон и контейнер, [AuthCredentials](../app/components/auth/Credentials.vue) за поля, [AuthYandexButton](../app/components/auth/YandexButton.vue) за кнопку Яндекса. |
| Добавить элемент управления | Реализации лежат в [ui/](../app/components/ui/), демонстрации в [kit/](../app/components/kit/). Подключи пример в шаблоне и в `sections` на [странице UI-kit](../app/pages/ui-kit.vue). |
| Собрать форму | [Пример с Yup и VeeValidate](../app/components/kit/Validation.vue) показывает `defineField`, передачу `v-model` и `v-bind`, обработку submit и сброс. [useAppForm](../app/composables/useAppForm.ts) начинает показывать ошибки после первой отправки. |
| Изменить поведение поля | [useFieldAttrs](../app/composables/ui/useFieldAttrs.ts) связывает поле с подсказкой и ошибкой. Логика выбора и дат живёт в [composables/ui/](../app/composables/ui/). |
| Разобраться с уведомлениями и диалогами | [app.vue](../app/app.vue) подключает провайдеры Reka UI и переносит уведомления в активный диалог. Порядок диалогов отслеживает [useModalStack](../app/composables/ui/useModalStack.ts). |

### Стили и иконки

- [main.css](../app/assets/css/main.css) подключает Tailwind 4, тему и общие стили полей, переключателей и всплывающих панелей. Цвета определены в [colors.css](../app/assets/css/theme/colors.css), радиусы — в [base.css](../app/assets/css/base.css). Порядок слоёв задан в [app.vue](../app/app.vue), чтобы при серверном рендеринге стили компонентов не перекрывали утилиты.
- В [breakpoints.css](../app/assets/css/theme/breakpoints.css) реальные границы задают `@custom-variant`. Значения `--breakpoint-*` управляют порядком генерации. Например, `grid-cols-2 sm:grid-cols-1` даёт одну колонку при ширине до 40rem. Для низких окон есть `compact-landscape`.
- Иконки подключаются через `@nuxt/icon`, например `<Icon name="heroicons:eye" />`. Локальные логотипы лежат в [icons/brand/](../app/assets/icons/brand/), пример — `brand:yandex`.

## Как проверить изменение

| Команда | Что проверяет |
| --- | --- |
| `pnpm format:check` | [Локальный форматтер](../format-client.mjs) проверяет Vue, CSS, JS и TS без перезаписи файлов. Markdown он пропускает. |
| `node --test tests/*.test.mjs` | [Тесты](../tests/) SQLite, форм, доступности полей, календаря, выбора и форматтера. Можно передать один файл, например `node --test tests/database.test.mjs`. |
| `pnpm exec tsc --noEmit -p .nuxt/tsconfig.server.json` | Типы серверного кода после `nuxt prepare` или сборки. |
| `pnpm build` и затем `pnpm preview` | Сборка Nuxt и её локальный просмотр. |

Для проверки формы открой `/ui-kit#validation`, отправь пустую форму, исправь значения и нажми «Сбросить». До следующей отправки ошибки снова должны быть скрыты. Тесты форматтера запускают дочерний процесс Node. Если в изолированном окружении не выводится имя `example.css`, проверь, разрешён ли `spawnSync`.
