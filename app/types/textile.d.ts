declare module 'textile-js' {
	export type Node = string | [string, ...(Node | Record<string, string>)[]]
	const textile: { jsonml(text: string): [string, ...Node[]] }
	export default textile
}
