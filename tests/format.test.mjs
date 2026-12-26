import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

test('format preserves literals', (t) => {
	const dir = mkdtempSync(join(tmpdir(), 'kit-format-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	const file = join(dir, 'example.vue')

	function run(check, source) {
		writeFileSync(file, source)

		const result = spawnSync(process.execPath, ['format-client.mjs', ...(check ? ['--check'] : []), dir], {
			encoding: 'utf8'
		})

		assert.equal(result.stderr, '')

		return { status: result.status, text: readFileSync(file, 'utf8') }
	}

	const before =
		'<template><i id="x" class="p-2 flex" /></template>\n<script setup>\nconst s = ",]"\nconst a = [1,]\n</script>\n'

	assert.equal(run(true, before).status, 1)
	assert.equal(run(true, before).text, before)

	const after = run(false, before).text

	assert.ok(after.includes('class="flex p-2" id="x"'))
	assert.ok(after.includes('",]"') && after.includes('[1]'))
	assert.equal(run(true, after).status, 0)
	assert.equal(run(false, after).text, after)

	const ignored = ['node_modules', '.nuxt', '.git', '.output', 'dist']

	for (const name of ignored) {
		mkdirSync(join(dir, name))
		writeFileSync(join(dir, name, 'sample.ts'), 'const a=[1,]')
	}

	const content = 'const text = `x\n   b,]\n`'
	const result = run(false, '<script setup>\n   ' + content + '\n</script>')

	assert.ok(result.text.includes('\t' + content))
	for (const name of ignored) assert.equal(readFileSync(join(dir, name, 'sample.ts'), 'utf8'), 'const a=[1,]')
})

test('format preserves Vue binding precedence', (t) => {
	const dir = mkdtempSync(join(tmpdir(), 'kit-bind-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	const file = join(dir, 'example.vue')

	const input =
		'<template><input v-bind="attrs" id="own"><input class="flex" v-bind="attrs" title="demo"></template>'

	writeFileSync(file, input)

	const result = spawnSync(process.execPath, ['format-client.mjs', file], { encoding: 'utf8' })

	assert.equal(result.status, 0, result.stderr)
	assert.equal(readFileSync(file, 'utf8'), input)
})

test('format orders Vue blocks and pads script and style bodies once', (t) => {
	const dir = mkdtempSync(join(tmpdir(), 'kit-blocks-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	const file = join(dir, 'example.vue')
	const template = '<template><template v-if="show">{{ text }}</template></template>'
	const code = 'const text = `first\n\nlast`'

	const before = [
		'<style scoped>.a { color: red }</style>',
		'<script setup lang="ts">\n' + code + '\n</script>',
		template,
		'<style>\n\n\n.b {}\n\n\n</style>'
	].join('\n')

	const expected = [
		template,
		'<script setup lang="ts">\n\n' + code + '\n\n</script>',
		'<style scoped>\n\n.a { color: red }\n\n</style>',
		'<style>\n\n.b {}\n\n</style>'
	].join('\n\n')

	writeFileSync(file, before)

	for (const args of [[], ['--check']]) {
		const result = spawnSync(process.execPath, ['format-client.mjs', ...args, file], { encoding: 'utf8' })

		assert.equal(result.status, 0, result.stderr)
		assert.equal(readFileSync(file, 'utf8'), expected)
	}
})

test('format separates imports, functions, template sections and nested CSS rules', (t) => {
	const dir = mkdtempSync(join(tmpdir(), 'kit-spacing-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	const vue = join(dir, 'example.vue')
	const css = join(dir, 'example.css')
	const ts = join(dir, 'example.ts')
	const imports = "import { ref } from 'vue'\nimport type { Ref } from 'vue'"
	const script = imports + '\nconst count: Ref<number> = ref(0)\nfunction reset() {\n\tcount.value = 0\n}'
	const rules = '@layer components {\n\t.a {\n\t\tcontent: "}";\n\t\t&:hover {}\n\t\t&:focus {}\n\t}\n\t.b {}\n}'
	const template = '<template>\n\t<header>\n\t\tTitle\n\t</header>\n\t<main />\n</template>'

	writeFileSync(ts, script)
	writeFileSync(css, rules)

	writeFileSync(
		vue,
		template +
			'\n\n<script setup lang="ts">\n\n' +
			script +
			'\n\n</script>\n\n<style>\n\n' +
			rules +
			'\n\n</style>'
	)

	const run = (...args) => spawnSync(process.execPath, ['format-client.mjs', ...args, dir], { encoding: 'utf8' })

	const check = run('--check')

	assert.equal(check.stderr, '')
	assert.equal(check.status, 1)
	assert.match(check.stdout, /example\.css/)
	assert.equal(readFileSync(css, 'utf8'), rules)

	const result = run()

	assert.equal(result.status, 0, result.stderr)

	const formatted = readFileSync(vue, 'utf8')

	const expectedScript =
		imports + '\n\nconst count: Ref<number> = ref(0)\n\nfunction reset() {\n\tcount.value = 0\n}'

	const expectedCss =
		'@layer components {\n\t.a {\n\t\tcontent: "}";\n\n\t\t&:hover {}\n\n\t\t&:focus {}\n\t}\n\n\t.b {}\n}'

	assert.equal(readFileSync(ts, 'utf8'), expectedScript)
	assert.equal(readFileSync(css, 'utf8'), expectedCss)
	assert.ok(formatted.includes(expectedScript))
	assert.ok(formatted.includes(expectedCss))
	assert.ok(formatted.includes('</header>\n\n\t<main />'))
	assert.equal(run('--check').status, 0)
})

test('format preserves template whitespace and sparse arrays in typed exports', (t) => {
	const dir = mkdtempSync(join(tmpdir(), 'kit-typescript-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	const file = join(dir, 'example.ts')
	const literal = 'const text = `Привет\n   ${name}\n   `'

	const before = [
		'export type Item = { name: string }',
		'export function items<T extends Item>(name: string) {',
		'   ' + literal,
		'   const values = [text,,]',
		'   return { values, /* keep */ } satisfies Record<string, unknown>',
		'}'
	].join('\n')

	writeFileSync(file, before)

	const result = spawnSync(process.execPath, ['format-client.mjs', file], { encoding: 'utf8' })

	assert.equal(result.status, 0, result.stderr)

	assert.equal(readFileSync(file, 'utf8'), [
		'export type Item = { name: string }',
		'',
		'export function items<T extends Item>(name: string) {',
		'\t' + literal,
		'',
		'\tconst values = [text,,]',
		'',
		'\treturn { values /* keep */ } satisfies Record<string, unknown>',
		'}'
	].join('\n'))
})
