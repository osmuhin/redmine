/** Числовые ID из REST должны быть целыми и представимыми без потери точности. */
export function isPositiveId(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

/** В параметрах URL и HTML принимаем только десятичную запись ID без ведущих нулей. */
export function parsePositiveId(value: unknown) {
	if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
		return
	}

	const id = Number(value)

	return isPositiveId(id) ? id : undefined
}
