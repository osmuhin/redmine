import { find } from 'linkifyjs'
import textile, { type Node } from 'textile-js'
import { h, type VNode } from 'vue'

type Content = (VNode | string)[]

const tags = new Set([
	'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code',
	'strong', 'b', 'em', 'i', 'del', 'ins', 'sup', 'sub', 'cite', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
	'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'
])

/** Не переносим атрибуты из HTML Redmine. Проверяем адрес после разрешения относительных путей. */
function link(address: string, label: Content, base?: string): Content {
	const url = URL.parse(address, base && base + '/')

	if (!url || !['https:', 'http:', 'mailto:'].includes(url.protocol)) {
		return label
	}

	const href = /^https?:\/\//i.test(address) ? address : url.href

	return [h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label)]
}

/** Textile заменяет кавычки, тире и другие знаки числовыми HTML-сущностями. */
function decode(text: string) {
	return text.replace(/&#(\d{1,7});/g, (entity, value) => Number(value) <= 0x10ffff ? String.fromCodePoint(Number(value)) : entity)
		.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&')
}

/**
 * Временно заменяем адреса маркерами, чтобы Textile не менял двойные дефисы,
 * аббревиатуры и скобки в URL. Разделители ячеек и кавычки оставляем парсеру.
 */
function protectLinks(text: string) {
	const matches = find(text.replace(/[<>«»“”"|]/g, ' '), { defaultProtocol: 'https' })
	let marker = '\uE000'

	while (text.includes(marker)) marker += '\uE000'

	const pattern = new RegExp(marker + '(\\d+)' + marker, 'g')
	let source = ''
	let offset = 0

	for (const [index, match] of matches.entries()) {
		const before = text[match.start - 1]

		if ((before === '@' || before === '*') && match.value.endsWith(before)) {
			match.value = match.value.slice(0, -1)
			match.href = match.href.slice(0, -1)
			match.end--
		}

		source += text.slice(offset, match.start) + marker + index + marker
		offset = match.end
	}

	function restore(value: string) {
		return value.replace(pattern, (_, index) => matches[index]!.value)
	}

	function inline(value: string, auto: boolean): Content {
		if (!auto) return [restore(value)]

		return value.split(pattern).flatMap((part, index) => {
			if (index % 2 === 0) return [decode(part)]

			const match = matches[Number(part)]!

			return link(match.href, [match.value])
		})
	}

	return { source: source + text.slice(offset), restore, inline }
}

/** Собирает Vue-узлы без v-html. Внутри готовых ссылок и кода автоссылки отключены. */
export function renderTextile(text: string, base?: string): Content {
	const { source, restore, inline } = protectLinks(text.replaceAll('\r\n', '\n'))

	function render(node: Node, auto: boolean): Content {
		if (typeof node === 'string') return inline(node, auto)

		const [tag, ...parts] = node

		if (['script', 'style', 'iframe', 'object', '!'].includes(tag)) return []

		const attrs = parts[0] && typeof parts[0] === 'object' && !Array.isArray(parts[0]) ? parts.shift() as Record<string, string> : {}
		const children = parts as Node[]
		const content = children.flatMap(child => render(child, auto && !['a', 'pre', 'code'].includes(tag)))

		if (tag === 'a' && auto && typeof attrs.href === 'string') {
			const address = restore(attrs.href)
			const match = find(address, { defaultProtocol: 'https' })[0]

			return link(match?.value === address ? match.href : address, content, base)
		}

		return tags.has(tag) ? [h(tag, content)] : content
	}

	try {
		const [, ...nodes] = textile.jsonml(source)

		return nodes.flatMap(node => render(node, true))
	} catch {
		return [h('p', { class: 'whitespace-pre-wrap' }, inline(source, true))]
	}
}
