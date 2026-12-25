import type { Option } from '~/types/ui'

export function orderPeople(me: Option, author: Option, participants: Option[], others: Option[]) {
	const seen = new Set<string>()

	return [me, author, ...participants, ...others].filter((p) => {
		if (seen.has(p.id)) return false

		seen.add(p.id)

		return true
	})
}
