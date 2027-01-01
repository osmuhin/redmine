import { find } from 'linkifyjs'

interface ProjectResource {
	label: string
	value: string
	href?: string
}

const fields = [
	{ label: 'Сайт', name: /^(?:основной |рабочий )?сайт/i },
	{ label: 'Тестовая площадка', name: /^тестов(?:ая площадка|ый сайт)/i },
	{ label: 'Тип клиента', name: /^тип\s+клиента/i, text: true },
	{ label: 'CMS', name: /^(?:тип и версия )?(?:cms|цмс)/i, text: true },
	{ label: 'Figma', name: /^(?:макет(?:ы)? (?:в )?)?(?:figma|фигма)/i },
	{ label: 'Sugar', name: /^(?:доступы в )?sugar(?:crm)?/i },
	{ label: 'CanapeCRM', name: /^(?:(?:проект в )?canape\s*crm|проект в crm)/i },
	{ label: 'Файловый сервер', name: /^(?:файл(?:овый)?[ -]?сервер|папка на сервере)/i, text: true },
	{ label: 'Тип выкладки', name: /^(?:(?:тип|особенности) выкладки|выкладка(?=\s+по\s))/i, text: true, format: deploymentMethod }
]

function deploymentMethod(value: string) {
	return /^(?:выкладка\s+)?(?:по\s+)?(?:git|гит)у?$/i.test(value) ? 'по гиту' : value
}

/** Под одной подписью в Redmine встречаются и карточки проектов, и сделки, и услуги. */
function isCanapeProject(prefix: string, url: URL) {
	if (!/canape/i.test(prefix) && !/^crm\.canapecrm\.ru\.?$/.test(url.hostname)) return false

	return /^\/projects?\/[^/]+/.test(url.pathname)
}

function resourceLink(value: string) {
	const match = find(value.replace(/\\+$/, ''), { defaultProtocol: 'https' })[0]

	if (match?.type !== 'url' || match.start !== 0) return

	const url = URL.parse(match.href)

	if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) return

	return url
}

/** Читаем подписанные строки и строки таблиц Textile в порядке полей сводки. */
export function projectResources(description: string): ProjectResource[] {
	const result = new Map<string, ProjectResource>()

	for (const source of description.split(/\r?\n/)) {
		const line = source.replace(/&(?:#x20|#32|nbsp);/gi, ' ')
			.replace(/^[\s|*#_."•-]+/, '').replace(/[\s|*]+$/, '')
			.replace(/^h[1-6]\.\s+[*_"]*/i, '')
			.replace(/\[([^\]]+)\]\((https?:\/\/\S+)\)/i, (_, title, url, offset) => offset === 0 ? title + ': ' + url : url)

		for (const { label, name, text, format } of fields) {
			if (result.has(label)) continue

			const prefix = line.match(name)?.[0]

			if (!prefix) continue

			const rest = line.slice(prefix.length)

			if (!/^[*"_:|\s–—-]/.test(rest)) continue

			const value = rest.replace(/^[*"_:|\s–—-]+/, '').replace(/^([^"]+)":(?=https?:\/\/)/i, '')

			if (!value) continue

			const link = resourceLink(value)

			if (link) {
				if (label === 'CanapeCRM' && !isCanapeProject(prefix, link)) continue

				result.set(label, { label, value: link.host, href: link.href })
			} else if (text && !value.includes('://')) {
				result.set(label, { label, value: format?.(value) ?? value })
			}
		}
	}

	return fields.flatMap(({ label }) => result.get(label) ?? [])
}

export function clientTypeDot(value: string) {
	const tier = value.trim().toUpperCase()

	if (tier === 'А' || tier === 'A') return 'bg-tier-green'
	if (tier === 'Б' || tier === 'B') return 'bg-tier-yellow'
	if (/^[A-ZА-ЯЁ]$/.test(tier)) return 'bg-brown'
}
