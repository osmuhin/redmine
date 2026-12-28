<template>
	<header>
		<div class="flex items-center gap-5 rounded-[22px] bg-panel/95 px-4 py-[13px] inset-ring inset-ring-border-strong xl:gap-3 lg:flex-wrap lg:gap-0 lg:bg-transparent lg:p-0 lg:inset-ring-0">
			<nav
				class="menu flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap motion-safe:scroll-smooth lg:ml-3 lg:min-h-[60px] xs:ml-1"
				ref="menu"
				:class="{ 'lg:hidden': $slots.mobile }"
				aria-label="Основная навигация"
				@scroll="updateFade"
			>
				<UiClickable
					class="flex min-h-10 shrink-0 items-center rounded-(--ui-radius-lg) px-3.5 text-[15px] font-medium text-secondary hover:bg-highlight hover:text-primary focus-visible:-outline-offset-2 aria-[current]:bg-white/12 aria-[current]:font-semibold aria-[current]:text-primary xl:px-2.5 lg:px-4 lg:text-sm xs:px-2.5"
					v-for="section in sections"
					:key="section"
					:to="section === 'Мои задачи' ? '/tasks' : undefined"
					:aria-current="section === 'Мои задачи' ? 'page' : undefined"
				>
					{{ section }}
				</UiClickable>
			</nav>

			<div class="mr-3 hidden min-w-0 flex-1 items-center gap-2 lg:flex xs:mr-1 xs:gap-1" v-if="$slots.mobile">
				<slot name="mobile" />
			</div>

			<WorkspaceProfileButton class="hidden lg:flex" />

			<UiClickable class="flex min-h-[42px] w-[268px] items-center gap-1.5 rounded-(--ui-radius-base) bg-[#25232e] px-3 text-sm text-body inset-ring inset-ring-accent/15 lg:mt-[13px] lg:min-h-[46px] lg:w-full lg:gap-3 lg:px-3.5 xs:gap-2 xs:px-3" v-if="demo">
				<Icon class="shrink-0 text-accent" name="heroicons:clock" size="20" aria-hidden="true" />
				Сегодня
				<strong class="mx-1 text-[15px] font-semibold whitespace-nowrap text-primary lg:mx-2 xs:mx-0">5:15 / 8:00</strong>
				<UiProgress class="h-1.5 flex-1 rounded-full bg-white/10" :value="66" label="Учтено за сегодня" />
				<Icon name="heroicons:chevron-down" size="14" aria-hidden="true" />
			</UiClickable>

			<slot v-else name="today" />

			<WorkspaceProfileButton class="flex lg:hidden" />
		</div>

		<div class="mt-3.5 flex min-h-10 items-center gap-3 rounded-(--ui-radius-lg) bg-[#2b211b] px-4 text-sm leading-5 text-warning inset-ring inset-ring-warning/20 lg:mt-2 lg:gap-2 lg:px-3 md:text-[13px] xs:gap-1.5 xs:px-2 xs:text-xs" v-if="demo">
			<span class="grid size-5 shrink-0 place-items-center rounded-full bg-warning/15 font-semibold" aria-hidden="true">!</span>
			<strong class="font-semibold text-[#ffd09b]">Не хватает 8 ч 30 мин</strong>
			<span class="ml-3 border-l border-warning/25 pl-5 text-[#dbb898] md:hidden">Вчера — 30 мин <span class="mx-4">·</span> 18 декабря — 8 ч</span>

			<UiClickable class="ml-auto flex min-h-10 shrink-0 items-center gap-2 font-semibold xs:gap-1">
				<span>Дополнить<span class="md:hidden"> время</span></span>
				<Icon name="heroicons:arrow-right" size="16" aria-hidden="true" />
			</UiClickable>
		</div>
	</header>
</template>

<script setup lang="ts">

withDefaults(defineProps<{ demo?: boolean }>(), { demo: true })

const sections = ['Мои задачи', 'Трудозатраты', 'Превышения', 'Обучение', 'Консультации']
const menu = useTemplateRef('menu')

function updateFade() {
	const element = menu.value

	if (!element) return

	const { scrollLeft, scrollWidth, clientWidth } = element

	element.style.setProperty('--hidden-left', scrollLeft + 'px')
	element.style.setProperty('--hidden-right', scrollWidth - clientWidth - scrollLeft + 'px')
}

onMounted(() => {
	if (!menu.value) return

	const observer = new ResizeObserver(updateFade)

	observer.observe(menu.value)
	onBeforeUnmount(() => observer.disconnect())
})

</script>

<style scoped>

.menu {
	--fade-width: min(4rem, 24%);
	--left: clamp(0px, var(--hidden-left, 0px), var(--fade-width));
	--right: clamp(0px, var(--hidden-right, 0px), var(--fade-width));

	scrollbar-width: none;
	scroll-padding-inline: var(--fade-width);
	mask-image: linear-gradient(to right, transparent, black var(--left), black calc(100% - var(--right)), transparent);
}

</style>
