import assert from 'node:assert/strict'
import { test } from 'node:test'
import { h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { renderTextile } from '../app/utils/textile.ts'

function render(text) {
	return renderToString(h('div', renderTextile(text, 'https://redmine.example.org/rm')))
}

test('renders Textile blocks, inline markup and line breaks in Russian text', async () => {
	const html = await render('h2. Заголовок\r\n\r\n*Важно* и _курсив_\r\nДалее\r\n\r\n* Раз\r\n* Два\r\n\r\n|_. Имя|_. Роль|\n|Анна|Тест|')

	assert.match(html, /<h2>Заголовок<\/h2>/)
	assert.match(html, /<strong>Важно<\/strong> и <em>курсив<\/em><br>\s*Далее/)
	assert.match(html, /<ul>\s*<li>Раз<\/li>\s*<li>Два<\/li>/)
	assert.match(html, /<table>.*<th>Имя<\/th>.*<td>Анна<\/td>/s)
})

test('links bare addresses, email and labeled links exactly once', async () => {
	const html = await render('"Документы":https://example.org/doc и https://example.org/ABC/path?a=1&b=2, www.example.org.\nuser@example.org "Задача":/issues/7')

	assert.equal(html.match(/<a /g).length, 5)
	assert.match(html, /href="https:\/\/example.org\/doc"[^>]*>Документы<\/a>/)
	assert.ok(html.includes('href="https://example.org/ABC/path?a=1&amp;b=2"'))
	assert.ok(html.includes('href="https://www.example.org"'))
	assert.ok(html.includes('href="mailto:user@example.org"'))
	assert.ok(html.includes('href="https://redmine.example.org/issues/7"'))
	assert.ok(html.includes('rel="noopener noreferrer"'))
})

test('keeps code literal and ignores unsafe elements, attributes and protocols', async () => {
	const html = await render('@https://example.org@\n\n<pre><code>https://example.org</code></pre>\n\n<script>alert(1)</script>\n\n<img src=x onerror=alert(1)> <a href="javascript:alert(1)">Текст</a> "Данные":data:text/html,test\n\np{color:red}. OK')

	assert.doesNotMatch(html, /<a |<script|<img|onerror|style=|javascript:|data:text/)
	assert.ok(html.includes('Текст'))
	assert.ok(html.includes('<code>https://example.org</code>'))
})

test('Textile typography never rewrites URL paths and punctuation stays outside the link', async () => {
	const html = await render('"Адрес":example.org и «https://example.org/ABC(DEF)/a--b».\n\n|https://example.org/file|Текст|')

	assert.ok(html.includes('href="https://example.org"'))
	assert.ok(html.includes('href="https://example.org/ABC(DEF)/a--b"'))
	assert.ok(html.includes('href="https://example.org/file"'))
})
