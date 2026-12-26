import { readFileSync, readdirSync, writeFileSync, lstatSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { babelParse, parse, walk } from '@vue/compiler-sfc'
import { NodeTypes, parse as parseMarkup } from '@vue/compiler-dom'
import { createSorter } from 'prettier-plugin-tailwindcss/sorter'
import { miniorganize } from 'prettier-plugin-organize-attributes/lib/organize.js'
import { PRESETS, PRESET_KEYS } from 'prettier-plugin-organize-attributes/lib/presets.js'
import postcss from 'postcss'

const root = import.meta.dirname
const sorter = await createSorter({ stylesheetPath: join(root, 'app/assets/css/main.css') })

const ignored = new Set([
	'.git',
	'.nuxt',
	'.output',
	'.superpowers',
	'dist',
	'node_modules',
	'test-results',
	'playwright-report'
])

const check = process.argv.includes('--check')
const paths = process.argv.slice(2).filter((arg) => arg !== '--check')

function edit(source, edits) {
	for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0] || b[1] - a[1])) {
		source = source.slice(0, start) + value + source.slice(end)
	}

	return source
}

function formatCss(source) {
	const root = postcss.parse(source)
	const gap = source.includes('\r\n') ? '\r\n\r\n' : '\n\n'

	root.walk((node) => {
		const previous = node.prev()

		if (!previous) return

		const block = node.nodes || previous.nodes
		const afterImports = previous.name === 'import' && node.name !== 'import'

		if (!block && !afterImports) return
		if (previous.type === 'comment' || (node.type === 'comment' && !node.raws.before.includes('\n'))) return

		const indent = node.raws.before.includes('\n') ? node.raws.before.split('\n').at(-1) : ''

		node.raws.before = gap + indent
	})

	return root.toString()
}

function statementGroup(node) {
	if (node.type === 'ExportNamedDeclaration' || node.type === 'ExportDefaultDeclaration') {
		if (node.declaration) return statementGroup(node.declaration)
	}

	if (node.type === 'ImportDeclaration') return 'import'

	if (['FunctionDeclaration', 'ClassDeclaration', 'TSInterfaceDeclaration'].includes(node.type))
		return 'block'

	if (node.type === 'TSTypeAliasDeclaration') return 'type'
	if (node.type === 'ReturnStatement') return 'return'
	if (node.type === 'IfStatement') return 'condition'

	if (node.type === 'VariableDeclaration') {
		const value = node.declarations[0].init

		if (value?.type === 'ArrowFunctionExpression' || value?.type === 'FunctionExpression') return 'block'

		if (value?.type === 'CallExpression' && value.callee.type === 'Identifier') {
			const name = value.callee.name

			if (['defineProps', 'defineModel', 'defineEmits', 'defineSlots', 'withDefaults'].includes(name))
				return 'macro'

			if (name === 'computed') return 'computed'
		}

		return 'declaration'
	}

	return 'statement'
}

function separateStatements(statements, source, start, edits) {
	const newline = source.includes('\r\n') ? '\r\n' : '\n'

	for (let i = 1; i < statements.length; i++) {
		const prev = statements[i - 1]
		const next = statements[i]
		const group = statementGroup(prev)
		const between = source.slice(prev.end, next.start)

		if (group === 'import' && next.type === 'ImportDeclaration') continue

		if (
			group !== 'block' &&
			group === statementGroup(next) &&
			prev.loc.start.line === prev.loc.end.line &&
			next.loc.start.line === next.loc.end.line
		)
			continue

		// Keep trailing comments on their line and leading comments with the following statement.
		const lineBreak = between.indexOf('\n')

		if (lineBreak === -1) {
			if (group === 'import' && !between.trim())
				edits.push([start + prev.end, start + next.start, newline.repeat(2)])

			continue
		}

		if (between.slice(0, lineBreak).includes('/*')) continue
		if (/^[ \t]*\r?\n/.test(between.slice(lineBreak + 1))) continue

		const position = start + prev.end + lineBreak + 1

		edits.push([position, position, newline])
	}
}

function scriptEdits(source, start, edits) {
	const { program, tokens } = babelParse(source, {
		sourceType: 'unambiguous',
		plugins: ['typescript', 'decorators-legacy'],
		tokens: true
	})

	walk(program, {
		enter(node) {
			if (node.type === 'Program' || node.type === 'BlockStatement')
				separateStatements([...node.directives, ...node.body], source, start, edits)

			if (node.type !== 'ArrayExpression' && node.type !== 'ObjectExpression') return
			if (node.type === 'ArrayExpression' && node.elements.at(-1) === null) return

			const comma = node.extra?.trailingComma

			if (comma != null) edits.push([start + comma, start + comma + 1, ''])
		}
	})

	// Only indent gaps between tokens. A template token may contain leading spaces.
	let previousEnd = 0

	for (const token of tokens) {
		const end = token.start
		const lineStart = end - token.loc.start.column
		const inGap = lineStart >= previousEnd

		previousEnd = token.end

		if (!inGap || !token.type.label || token.type.label === 'eof') continue

		const indent = source.slice(lineStart, end)

		if (/^(   )+$/.test(indent))
			edits.push([start + lineStart, start + end, '\t'.repeat(indent.length / 3)])
	}
}

function templateEdits(node, edits, source) {
	if (node.type === NodeTypes.ELEMENT) {
		// Vue applies spreads in source order. A later binding can override earlier attributes.
		const hasSpread = node.props.some(
			(prop) => prop.type === NodeTypes.DIRECTIVE && ['bind', 'on'].includes(prop.name) && !prop.arg?.isStatic
		)

		const sorted = hasSpread
			? node.props
			: miniorganize(node.props, {
					presets: PRESETS,
					groups: [PRESET_KEYS.$VUE],
					sort: false,
					map: (prop) =>
						prop.type === NodeTypes.ATTRIBUTE ? prop.name : prop.rawName || prop.loc.source.split('=')[0]
				}).flat

		sorted.forEach((prop, i) => {
			let value = prop.loc.source

			if (prop.name === 'class' && prop.value) {
				const raw = prop.value.loc.source
				const [classes] = sorter.sortClassAttributes([raw.slice(1, -1)])

				if (/^["']/.test(raw)) value = value.slice(0, -raw.length) + raw[0] + classes + raw[0]
			}

			const { start, end } = node.props[i].loc

			edits.push([start.offset, end.offset, value])
		})
	}

	if (node.tag === 'pre' || node.tag === 'textarea') return

	node.children?.forEach((child, index) => {
		const prev = node.children[index - 1]

		if (
			prev?.type === NodeTypes.ELEMENT &&
			child.type === NodeTypes.ELEMENT &&
			(prev.loc.source.includes('\n') || child.loc.source.includes('\n'))
		) {
			const from = prev.loc.end.offset
			const space = source.slice(from, child.loc.start.offset)

			if (/^\r?\n[ \t]*$/.test(space)) edits.push([from, from, space.startsWith('\r') ? '\r\n' : '\n'])
		}

		templateEdits(child, edits, source)
	})
}

function formatVueBlocks(source) {
	const order = ['template', 'script', 'style']
	const { children } = parseMarkup(source, { parseMode: 'sfc', expressionPlugins: ['typescript'] })
	const blocks = children.filter((node) => node.type === NodeTypes.ELEMENT && order.includes(node.tag))
	const sorted = blocks.toSorted((a, b) => order.indexOf(a.tag) - order.indexOf(b.tag))
	const newline = source.includes('\r\n') ? '\r\n' : '\n'
	const gap = newline.repeat(2)

	const edits = blocks.map(({ loc }, index) => {
		const { tag, loc: block, innerLoc } = sorted[index]
		let text = block.source

		if (tag !== 'template' && innerLoc?.source.trim()) {
			const body = innerLoc.source.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd()

			text =
				source.slice(block.start.offset, innerLoc.start.offset) +
				gap +
				body +
				gap +
				source.slice(innerLoc.end.offset, block.end.offset)
		}

		// Keep comments and custom blocks in their original positions.
		const previousEnd = blocks[index - 1]?.loc.end.offset

		if (previousEnd !== undefined && !source.slice(previousEnd, loc.start.offset).trim()) {
			return [previousEnd, loc.end.offset, gap + text]
		}

		return [loc.start.offset, loc.end.offset, text]
	})

	return edit(source, edits)
}

function format(path) {
	if (ignored.has(basename(path))) return

	const stat = lstatSync(path)

	if (stat.isSymbolicLink()) return
	if (stat.isDirectory()) return readdirSync(path).forEach((name) => format(join(path, name)))
	if (!/\.(css|vue|ts|[cm]?js)$/.test(path)) return

	const source = readFileSync(path, 'utf8')
	const edits = []

	if (path.endsWith('.vue')) {
		const { descriptor, errors } = parse(source, { filename: path })

		if (errors.length) throw errors[0]
		if (descriptor.template?.ast) templateEdits(descriptor.template.ast, edits, source)

		for (const block of [descriptor.scriptSetup, descriptor.script]) {
			if (block) scriptEdits(block.content, block.loc.start.offset, edits)
		}

		for (const block of descriptor.styles) {
			if (!block.lang || block.lang === 'css') {
				edits.push([block.loc.start.offset, block.loc.end.offset, formatCss(block.content)])
			}
		}
	} else if (path.endsWith('.css')) {
		edits.push([0, source.length, formatCss(source)])
	} else scriptEdits(source, 0, edits)

	const formatted = edit(source, edits)
	const output = path.endsWith('.vue') ? formatVueBlocks(formatted) : formatted

	if (source === output) return

	console.log(relative(root, path))

	if (check) process.exitCode = 1
	else writeFileSync(path, output)
}

for (const path of paths.length ? paths : [root]) format(resolve(path))
