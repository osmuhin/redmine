import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clientTypeDot, projectResources } from '../app/utils/projectResources.ts'

test('extracts labeled links and values from the project description', () => {
	const fields = projectResources([
		'Сайт: [https://tytkolesa.ru/](https://tytkolesa.ru/)',
		'&#x20;Тестовая площадка: https://tytkolesa.canapetest.ru/',
		'CMS – Bitrix',
		'"Figma":https://www.figma.com/design/123?node-id=0-1',
		'*Sugar:* https://crm.example.org/project/42',
		'Файл сервер: \\\\server\\projects\\website',
		'Тип выкладки: по гиту'
	].join('\r\n'))

	assert.deepEqual(fields.map(field => field.label), ['Сайт', 'Тестовая площадка', 'CMS', 'Figma', 'Sugar', 'Файловый сервер', 'Тип выкладки'])
	assert.equal(fields[0].href, 'https://tytkolesa.ru/')
	assert.equal(fields[1].href, 'https://tytkolesa.canapetest.ru/')
	assert.equal(fields[2].value, 'Bitrix')
	assert.equal(fields[3].href, 'https://www.figma.com/design/123?node-id=0-1')
	assert.equal(fields[4].href, 'https://crm.example.org/project/42')
	assert.equal(fields[5].value, '\\\\server\\projects\\website')
	assert.equal(fields[6].value, 'по гиту')
})

test('ignores unrelated prose, credentials, missing values and unsafe destinations', () => {
	assert.deepEqual(projectResources(''), [])
	assert.deepEqual(projectResources('Доступы хранятся в Sugar.\nСайт: https://name:secret@example.org\nFigma: javascript:alert(1)\nCMS:\nТип выкладки: '), [])
})

test('recognizes Textile table cells, linked labels and repeated fields', () => {
	const fields = projectResources('|_. Сайт|example.org|\nСайт: https://other.example.org\n*CMS:* 1С-Битрикс\n"Макет в Figma":https://figma.com/file/42')

	assert.equal(fields.length, 3)
	assert.equal(fields[0].href, 'https://example.org/')
	assert.equal(fields[1].value, '1С-Битрикс')
	assert.equal(fields[2].href, 'https://figma.com/file/42')
})

test('uses link destinations even when the visible titles differ', () => {
	const fields = projectResources([
		'Сайт: [Перейти на сайт](https://example.org/catalog)',
		'Figma: "Открыть макет":https://www.figma.com/design/1',
		'[Sugar](https://crm.example.org/project/42)'
	].join('\n'))

	assert.deepEqual(fields.map(field => field.href), [
		'https://example.org/catalog',
		'https://www.figma.com/design/1',
		'https://crm.example.org/project/42'
	])
})

test('recognizes the project template and keeps full links and Windows paths', () => {
	const sugar = 'https://sugar.example.org/index.php?module=Accounts&action=DetailView&record=123-456'
	const folder = 'P:\\Проекты\\Сайты - 2026\\Тестовый проект'

	const fields = projectResources([
		'*Рабочий сайт:*  https://example.org',
		'*Тестовая площадка:*  https://test.example.org/',
		'*Папка на сервере:*  ' + folder,
		'*Макет в Figma:*  https://www.figma.com/design/123',
		'*Доступы в Sugar:* ' + sugar + '  Доступы у менеджера',
		'*Особенности выкладки:* Выкладка по GITу',
		'*Тип и версия CMS:* Canape CMS 4'
	].join('\r\n'))

	assert.equal(fields.length, 7)

	assert.deepEqual(fields.slice(4), [
		{ label: 'Sugar', value: 'sugar.example.org', href: sugar },
		{ label: 'Файловый сервер', value: folder },
		{ label: 'Тип выкладки', value: 'по гиту' }
	])

	assert.equal(fields[2].value, 'Canape CMS 4')
})

test('extracts the CanapeCRM project link from headings, linked labels and tables', () => {
	const href = 'https://crm.example.org/projects/42?tab=info#details'

	for (const line of [
		'h3. Проект в Canape CRM: ' + href,
		'"Проект в CanapeCRM":' + href,
		'[CanapeCRM](' + href + ')',
		'|_. Canape CRM|' + href + '|'
	]) {
		assert.deepEqual(projectResources(line), [{ label: 'CanapeCRM', value: 'crm.example.org', href }])
	}

	assert.deepEqual(projectResources('h3. Проект в Canape CRM: \nCanapeCRM: javascript:alert(1)'), [])
})

test('recognizes CanapeCRM project cards with abbreviated labels and bold Textile headings', () => {
	const href = 'https://crm.canapecrm.ru/project/42?tab=info#details'

	for (const line of ['*Проект в CRM:* ' + href, 'h3. *Проект в Canape CRM:* ' + href]) {
		assert.deepEqual(projectResources(line), [{ label: 'CanapeCRM', value: 'crm.canapecrm.ru', href }])
	}
})

test('skips unrelated CRM records and keeps the first valid CanapeCRM project', () => {
	const unrelated = [
		'*Проект в CRM:* https://crm.example.org/project/1',
		'h3. Проект в Canape CRM: https://crm.canapecrm.ru/deal/1',
		'Проект в Canape CRM: https://crm.canapecrm.ru/client/2',
		'*Проект в CRM:* https://crm.canapecrm.ru/service/3',
		'h3. Проект в Canape CRM: https://crm.canapecrm.ru/work/4',
		'CanapeCRM: https://crm.canapecrm.ru/deal/4/form/5'
	]

	const href = 'https://crm.canapecrm.ru/project/6'

	assert.deepEqual(projectResources(unrelated.join('\n')), [])
	assert.equal(projectResources([...unrelated, 'Проект в CRM: ' + href, 'CanapeCRM: https://crm.canapecrm.ru/project/7'].join('\n'))[0]?.href, href)
})

test('recognizes Git deployment headings and leaves other deployment methods unchanged', () => {
	for (const text of ['h2. ВЫКЛАДКА по ГИТУ', '*Особенности выкладки:* GIT', 'Тип выкладки: по гиту']) {
		assert.deepEqual(projectResources(text), [{ label: 'Тип выкладки', value: 'по гиту' }])
	}

	assert.deepEqual(projectResources('*Особенности выкладки:* вручную по FTP'), [{ label: 'Тип выкладки', value: 'вручную по FTP' }])
})

test('skips empty template rows and unrelated links', () => {
	assert.deepEqual(projectResources([
		'*Папка на сервере:*  ', '*Доступы в Sugar:* ', '*Особенности выкладки:* ', '*Тип и версия CMS:* ',
		'*Папка проекта:* https://cloud.example.org/', 'h2. Обсуждение выкладки по гиту', 'Проект в CRM: https://crm.example.org/'
	].join('\n')), [])
})

test('keeps trailing separators in folder paths but strips Markdown line breaks after links', () => {
	const fields = projectResources('Сайт: https://example.org/\\\nПапка на сервере: P:\\Проекты\\')

	assert.equal(fields[0].href, 'https://example.org/')
	assert.equal(fields[1].value, 'P:\\Проекты\\')
})

test('extracts the client type from plain text and Textile, skipping blank fields', () => {
	for (const text of ['Тип клиента: B2B', '*Тип клиента:* B2B', '|_. Тип клиента|B2B|']) {
		assert.deepEqual(projectResources(text), [{ label: 'Тип клиента', value: 'B2B' }])
	}

	assert.deepEqual(projectResources('*Тип клиента:*  \nТип проекта: сайт'), [])
})

test('client tier dots distinguish Cyrillic and Latin categories from ordinary text', () => {
	for (const value of ['А', 'A', 'а']) assert.equal(clientTypeDot(value), 'bg-tier-green')
	for (const value of ['Б', 'B', 'б']) assert.equal(clientTypeDot(value), 'bg-tier-yellow')
	for (const value of ['С', 'C', 'D', 'Д']) assert.equal(clientTypeDot(value), 'bg-brown')
	for (const value of ['B2B', '—', '']) assert.equal(clientTypeDot(value), undefined)
})
