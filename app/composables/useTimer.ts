import type { TimerState } from '~/types/time'

export function useTimer(now: () => number = Date.now) {
	const state = ref<TimerState>('Idle')
	const seconds = ref(0)

	let elapsed = 0
	let started = 0

	let interval: ReturnType<typeof setInterval> | undefined

	function tick() {
		seconds.value = Math.floor((elapsed + now() - started) / 1000)
	}

	function start() {
		if (state.value === 'Running') return

		started = now()
		state.value = 'Running'
		interval = setInterval(tick, 250)
	}

	function pause() {
		if (state.value !== 'Running') return

		clearInterval(interval)
		elapsed += now() - started
		seconds.value = Math.floor(elapsed / 1000)
		state.value = 'Paused'
	}

	function stop() {
		pause()

		return seconds.value
	}

	function reset() {
		clearInterval(interval)
		state.value = 'Idle'
		elapsed = 0
		seconds.value = 0
	}

	onScopeDispose(() => clearInterval(interval))

	return { state, seconds, start, pause, stop, reset }
}
