<template>
	<Teleport to="body">
		<div class="pointer-events-none fixed right-3 bottom-3 rounded bg-purple-200 px-2 py-1 font-mono text-xs text-zinc-950" data-testid="screen" aria-hidden="true">
			<span class="3xl:hidden!">base</span>
			<span class="hidden 3xl:inline 2xl:hidden!">3xl</span>
			<span class="hidden 2xl:inline xl:hidden!">2xl</span>
			<span class="hidden xl:inline lg:hidden!">xl</span>
			<span class="hidden lg:inline md:hidden!">lg</span>
			<span class="hidden md:inline sm:hidden!">md</span>
			<span class="hidden sm:inline xs:hidden!">sm</span>
			<span class="hidden xs:inline">xs</span>
		</div>
	</Teleport>
</template>
