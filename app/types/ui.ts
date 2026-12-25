export interface ClickableProps {
	href?: string
	disabled?: boolean
	type?: 'button' | 'submit' | 'reset'
	intensity?: number
	duration?: number
}

export type Option = { id: string; label: string; disabled?: boolean }
