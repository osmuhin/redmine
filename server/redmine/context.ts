import type { H3Event } from 'h3'
import { isPositiveId, parsePositiveId } from '#shared/utils/id'
import { readAuthBody, requireAuthPost, sessionCookie } from '#server/auth/http'
import { readRedmineAccess } from '#server/auth/sessions'
import { createRedmineClient, type RedmineClient } from './client'
import { RedmineError } from './http'

/**
 * Создаёт клиент текущего запроса по сессионной cookie и данным из SQLite.
 * Запрещает кеширование персонального ответа и возвращает ошибку 401 при отсутствии доступа.
 */
export function requireRedmine(event: H3Event) {
	setResponseHeader(event, 'Cache-Control', 'private, no-store')

	const access = readRedmineAccess(event.context.db, getCookie(event, sessionCookie))

	if (!access) {
		throw createError({ statusCode: 401 })
	}

	return createRedmineClient(access)
}

/**
 * Оборачивает обработчик Nitro проверкой сессии и передаёт ему клиент и событие запроса.
 * Для ошибок клиента сохраняет HTTP-статус, скрывая внутренние подробности от браузера.
 */
export function defineRedmineHandler<T>(handler: (client: RedmineClient, event: H3Event) => Promise<T>) {
	return defineEventHandler(async event => {
		const client = requireRedmine(event)

		try {
			return await handler(client, event)
		} catch (error) {
			if (error instanceof RedmineError) {
				throw createError({ statusCode: error.statusCode })
			}

			throw error
		}
	})
}

/** Разбирает параметр маршрута как положительный десятичный ID без ведущих нулей. При ошибке возвращает HTTP 400. */
export function positiveId(value: string | undefined) {
	const id = parsePositiveId(value)

	if (id === undefined) {
		throw createError({ statusCode: 400 })
	}

	return id
}

/** До обращения к Redmine проверяет источник запроса, ID и владельца открытой вкладки. */
export async function readIssueChange(event: H3Event, userId: number, field: 'statusId' | 'assigneeId') {
	requireAuthPost(event)

	const id = positiveId(getRouterParam(event, 'id'))
	const body = await readAuthBody<Record<string, unknown>>(event)
	const targetId = body?.[field]
	const fromId = body?.fromId
	const unassigned = field === 'assigneeId' && fromId === null

	if (!isPositiveId(body?.userId) || !isPositiveId(targetId) || (!unassigned && !isPositiveId(fromId))) {
		throw createError({ statusCode: 400 })
	}

	if (body.userId !== userId) {
		throw createError({ statusCode: 409 })
	}

	return { id, fromId, targetId }
}
