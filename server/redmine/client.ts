import { commentClient } from './comments.ts'
import { discardBody, isHtml, isRecord, RedmineError } from './http.ts'
import { issueAssignees, issueForm, issueStatuses } from './issue-form.ts'
import * as responses from './responses.ts'
import { transport, validId, type Access } from './transport.ts'
import type { IssueFields, IssueFilters, NewTimeEntry, RelationType, TimeFields, TimeFilters, Upload } from './types.ts'
import { currentUserPath, parseCurrentUser } from './user.ts'

/**
 * Заменяет пустые поля при чтении карточки и её вложений.
 * Для записи комментариев нужна полная история без пропущенных записей и изменений.
 */
function prepareForDisplay(issue: Record<string, unknown>) {
	responses.normalizeIssueSubject(issue)

	issue.journals ??= []

	if (Array.isArray(issue.journals)) {
		const journals = issue.journals.filter(item => item != null && item.id !== null)

		for (const item of journals) {
			if (!isRecord(item)) {
				throw new RedmineError(502, 'invalid_response')
			}

			item.private_notes ??= false
			item.details ??= []

			if (Array.isArray(item.details)) {
				item.details = item.details.filter(change => change != null && change.name !== null)
			}
		}

		issue.journals = journals
	}
}

/**
 * Кодирует имя файла для сегмента URL и параметра `filename*` при скачивании.
 * Отклоняет пустые имена, переходы по каталогам, разделители пути и переводы строк.
 *
 * @param status - Статус ошибки для имени от пользователя (400) или от Redmine (502).
 */
function filename(name: string, status = 400) {
	if (typeof name !== 'string' || !name || !name.isWellFormed() || name === '.' || name === '..' || /[/\\\r\n]/.test(name)) {
		throw new RedmineError(status, 'invalid_filename')
	}

	return encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))
}

/** Проверяет размер распакованного файла по мере чтения, в том числе без Content-Length. */
function checkedFileStream(stream: ReadableStream<Uint8Array>, size: number) {
	let remaining = size

	return stream.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
		transform(chunk, controller) {
			remaining -= chunk.byteLength

			if (remaining < 0) {
				throw new RedmineError(502, 'invalid_response')
			}

			controller.enqueue(chunk)
		},
		flush() {
			if (remaining !== 0) {
				throw new RedmineError(502, 'invalid_response')
			}
		}
	}))
}

/**
 * Создаёт клиент Redmine для одной сессии обёртки.
 * Все методы используют общий транспорт с персональным ключом и отдельным хранилищем cookies.
 *
 * @param access - Доступ, полученный после проверки локальной сессии.
 * @returns Методы работы с задачами, комментариями, файлами, проектами и временем.
 */
export function createRedmineClient(access: Access) {
	const http = transport(access)

	/**
	 * Сверяет ID из REST-профиля с владельцем сессии и возвращает ID, логин, имя и фамилию.
	 *
	 * @throws RedmineError с кодом `wrong_account`, если Redmine ответил от имени другого пользователя.
	 */
	async function currentUser() {
		const { user } = parseCurrentUser(await http.json(currentUserPath))

		if (user.id !== access.userId) {
			throw new RedmineError(403, 'wrong_account')
		}

		return user
	}

	/**
	 * Отправляет POST с полями ресурса и проверяет ID созданной записи.
	 *
	 * @param key - Ключ обёртки в теле запроса и ответа, например `issue` или `time_entry`.
	 */
	async function create<K extends keyof typeof responses.created>(path: string, key: K, body: object): Promise<responses.Created<K>> {
		const data = await http.json(path, { method: 'POST', contentType: 'application/json', body: JSON.stringify({ [key]: body }) })

		return responses.checked(data[key], responses.created[key])
	}

	/** Загружает справочник по пути `path` и проверяет, что под ключом `key` пришёл массив. */
	async function dictionary(key: string, path = key, signal?: AbortSignal) {
		const data = await http.json(path + '.json', { signal })

		return responses.checked(data[key], responses.dictionary)
	}

	const issues = {
		async options(id: number) {
			const { form } = await issueForm(http, access.userId, id)

			return { statuses: issueStatuses(form), assignees: issueAssignees(form) }
		},
		/** Собирает все страницы задач по фильтрам Redmine и объединяет дубли по ID. */
		list: (filters: IssueFilters = {}, signal?: AbortSignal) => http.list('issues', filters, 'issues.json', signal),
		/**
		 * Загружает задачу по ID, проверяет заголовок и структуру полученной истории.
		 *
		 * @param include - Разделы через запятую. По умолчанию запрашивает историю, вложения, связи, подзадачи и наблюдателей.
		 * @param mode - В режиме display допускает пустую тему и пропуски в истории. По умолчанию проверка строгая.
		 * @param signal - Сигнал отмены чтения задачи.
		 */
		async get(id: number, include = 'journals,attachments,relations,children,watchers', mode: 'strict' | 'display' = 'strict', signal?: AbortSignal) {
			const { issue } = await http.json('issues/' + validId(id) + '.json', { query: { include }, signal })

			if (mode === 'display' && isRecord(issue)) {
				prepareForDisplay(issue)
			}

			return responses.checked(issue, responses.issue, id)
		},
		/** Создаёт задачу в указанном проекте и возвращает запись с присвоенным Redmine номером. */
		create: (fields: IssueFields & { project_id: number; subject: string }) => create('issues.json', 'issue', fields),
		/** Передаёт указанные поля задачи через PUT. Для чтения результата вызови `issues.get`. */
		update: (id: number, fields: IssueFields) => http.write('PUT', 'issues/' + validId(id) + '.json', { issue: fields }),
		/** Отправляет DELETE по ID задачи. При наличии прав Redmine удаляет задачу целиком. */
		remove: (id: number) => http.write('DELETE', 'issues/' + validId(id) + '.json')
	}

	const files = {
		/**
		 * Передаёт содержимое файла в Redmine как двоичные данные с тайм-аутом в две минуты.
		 *
		 * @param contentType - MIME-тип для последующей привязки файла к задаче.
		 * @returns Имя, MIME-тип и токен загрузки для `files.attach` или поля `uploads` при создании задачи.
		 */
		async upload(name: string, bytes: Uint8Array<ArrayBuffer>, contentType = 'application/octet-stream'): Promise<Upload> {
			filename(name)

			const { upload } = await http.json('uploads.json', {
				method: 'POST', query: { filename: name }, body: bytes, contentType: 'application/octet-stream', timeout: 120000
			})

			if (!isRecord(upload) || typeof upload.token !== 'string' || !upload.token.trim()) {
				throw new RedmineError(502, 'invalid_response')
			}

			return { token: upload.token, filename: name, content_type: contentType }
		},
		/** Прикрепляет ранее загруженные файлы к задаче, передавая их токены в поле `uploads`. */
		attach: (id: number, uploads: Upload[]) => issues.update(id, { uploads }),
		/**
		 * Повторно читает вложения доступной задачи и строит адрес скачивания по ID и имени файла.
		 * Проверяет полноту ответа и отбрасывает HTML вместо файла, если вложение не объявлено как HTML.
		 *
		 * @param id - Номер задачи, которой должно принадлежать вложение.
		 * @param fileId - Номер вложения в Redmine.
		 * @param signal - Отменяет проверку вложения и скачивание файла.
		 * @returns Поток содержимого, исходное имя и его кодированная версия для заголовка ответа.
		 * @throws RedmineError со статусом 404, если такого файла нет среди вложений задачи.
		 */
		async download(id: number, fileId: number, signal?: AbortSignal) {
			validId(fileId)

			const issue = await issues.get(id, 'attachments', 'display', signal)
			const file = issue.attachments?.find(item => item?.id === fileId)

			if (!file) {
				throw new RedmineError(404)
			}

			// Не используем content_url из данных задачи для запроса с авторизацией.
			const name = file.filename ?? ''
			const encodedName = filename(name, 502)
			const path = 'attachments/download/' + fileId + '/' + encodedName
			const response = await http.request(path, { signal, timeout: 120000 })
			const { body, headers } = response
			const partial = response.status !== 200 || headers.has('content-range')
			const unexpectedHtml = isHtml(headers.get('content-type')) && !isHtml(file.content_type)

			// При сжатии Content-Length относится к переданным по сети байтам, а fetch уже распаковал тело.
			const length = headers.get('content-length')
			const encoding = headers.get('content-encoding')?.toLowerCase()
			const wrongSize = file.filesize != null && length !== null && (!encoding || encoding === 'identity') && Number(length) !== file.filesize

			if (!body || partial || unexpectedHtml || wrongSize) {
				await discardBody(response)

				throw new RedmineError(502, 'invalid_response')
			}

			const stream = file.filesize == null ? body : checkedFileStream(body, file.filesize)

			return { name, encodedName, stream }
		}
	}

	const timeEntries = {
		/** Загружает все страницы трудозатрат, подставляя ID владельца сессии в фильтр `user_id`. */
		list: (filters: TimeFilters = {}) => http.list('time_entries', { ...filters, user_id: access.userId }),
		/** Читает запись трудозатрат по её собственному ID и сверяет номер в ответе. */
		async get(id: number) {
			const data = await http.json('time_entries/' + validId(id) + '.json')

			return responses.checked(data.time_entry, responses.timeEntry, id)
		},
		/**
		 * Записывает время по задаче или проекту и возвращает созданную запись.
		 * Часы передаются десятичным числом. Каждый вызов отправляет отдельный POST.
		 */
		create: (fields: NewTimeEntry) => create('time_entries.json', 'time_entry', fields),
		/** Меняет переданные поля записи времени через PUT по ID этой записи. */
		update: (id: number, fields: Partial<TimeFields>) => http.write('PUT', 'time_entries/' + validId(id) + '.json', { time_entry: fields }),
		/** Удаляет одну запись трудозатрат по её ID через REST API. */
		remove: (id: number) => http.write('DELETE', 'time_entries/' + validId(id) + '.json')
	}

	const projects = {
		/** Собирает доступные пользователю проекты со всех страниц `projects.json`. */
		list: () => http.list('projects', {}),
		/** Запрашивает проект по числовому ID и позволяет ограничить время ожидания через `signal`. */
		async get(id: number, signal?: AbortSignal) {
			const data = await http.json('projects/' + validId(id) + '.json', { signal })

			return responses.checked(data.project, responses.project, id)
		},
		/** Загружает участников проекта со всех страниц, включая доступные сведения о группах и ролях. */
		members: (id: number) => http.list('memberships', {}, 'projects/' + validId(id) + '/memberships.json'),
		/** Читает версии конкретного проекта из раздела `versions` его REST-ответа. */
		versions: (id: number) => dictionary('versions', 'projects/' + validId(id) + '/versions'),
		/** Получает категории задач проекта по его ID из справочника `issue_categories`. */
		categories: (id: number) => dictionary('issue_categories', 'projects/' + validId(id) + '/issue_categories')
	}

	const dictionaries = {
		/** Загружает общий справочник статусов для расшифровки их ID в истории задач. */
		statuses: (signal?: AbortSignal) => dictionary('issue_statuses', 'issue_statuses', signal),
		/** Получает приоритеты из `enumerations` для отображения названий вместо ID. */
		priorities: (signal?: AbortSignal) => dictionary('issue_priorities', 'enumerations/issue_priorities', signal),
		/** Запрашивает виды деятельности, чьи ID используются в поле `activity_id` трудозатрат. */
		activities: () => dictionary('time_entry_activities', 'enumerations/time_entry_activities'),
		/** Читает справочник трекеров, определяющих типы задач в Redmine. */
		trackers: () => dictionary('trackers')
	}

	const relations = {
		/**
		 * Создаёт связь от задачи `id` к задаче `target` и возвращает запись связи.
		 *
		 * @param type - Тип и направление связи относительно исходной задачи.
		 * @param delay - Задержка в днях для связей с зависимостью по времени.
		 */
		add: (id: number, target: number, type: RelationType, delay?: number) => create('issues/' + validId(id) + '/relations.json', 'relation', {
			issue_to_id: validId(target), relation_type: type, delay
		}),
		/** Удаляет связь между задачами по ID самой связи. Обе задачи сохраняются. */
		remove: (id: number) => http.write('DELETE', 'relations/' + validId(id) + '.json')
	}

	const watchers = {
		/** Добавляет пользователя `userId` в наблюдатели задачи `id` через POST. */
		add: (id: number, userId: number) => http.write('POST', 'issues/' + validId(id) + '/watchers.json', { user_id: validId(userId) }),
		/** Исключает пользователя из наблюдателей по паре ID задачи и пользователя. */
		remove: (id: number, userId: number) => http.write('DELETE', 'issues/' + validId(id) + '/watchers/' + validId(userId) + '.json')
	}

	const comments = commentClient(http, access.userId, issues.get)

	return { userId: access.userId, currentUser, comments, issues, files, timeEntries, projects, dictionaries, relations, watchers }
}

export type RedmineClient = ReturnType<typeof createRedmineClient>
