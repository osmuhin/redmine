<template>
	<div class="task-textile min-w-0 wrap-anywhere text-body/85">
		<Content />
	</div>
</template>

<script setup lang="ts">

const props = defineProps<{ text: string }>()

const base = useState<string>('redmineBase')

const Content = () => renderTextile(props.text, base.value)

</script>

<style>

@layer components {
	.task-textile {
		& :is(strong, b, th) {
			font-weight: 700;
			color: var(--color-primary);
		}

		& :is(p, ul, ol, dl, blockquote, pre, table, hr) + * {
			margin-top: 0.75em;
		}

		& :is(h1, h2, h3, h4, h5, h6) {
			margin-block: 1em 0.35em;
			font-weight: 600;
			line-height: 1.35;
			color: var(--color-primary);

			&:first-child {
				margin-top: 0;
			}
		}

		& h1 {
			font-size: 1.3em;
		}

		& h2 {
			font-size: 1.15em;
		}

		& a, & a :is(strong, b) {
			color: var(--color-link);
			text-decoration: underline;
			text-underline-offset: 0.18em;
			text-decoration-thickness: 1px;

			&:hover {
				text-decoration-thickness: 2px;
			}
		}

		& :is(ul, ol, dd) {
			padding-inline-start: 1.5em;
		}

		& ul {
			list-style: disc;
		}

		& ol {
			list-style: decimal;
		}

		& blockquote {
			padding-inline-start: 1em;
			border-inline-start: 3px solid var(--color-border-strong);
			color: var(--color-secondary);
		}

		& :is(pre, code) {
			border-radius: var(--ui-radius-sm);
			background: var(--color-highlight);
		}

		& code {
			padding: 0.1em 0.3em;
			font-size: 0.9em;
		}

		& pre {
			overflow-x: auto;
			padding: 0.75em;

			& code {
				padding: 0;
				background: transparent;
			}
		}

		& table {
			display: block;
			overflow-x: auto;
			text-align: left;
		}

		& :is(th, td) {
			padding: 0.35em 0.7em;
			border: 1px solid var(--color-border-strong);
		}

		& th {
			background: var(--color-highlight);
		}
	}
}

</style>
