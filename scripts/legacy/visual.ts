type Step = Record<string, string>

// Cloned selectors may still point at an element in the source selector.
export function visualTargets(steps: Step[]) {
	const byId = new Map(steps.map((step) => [step.id, step]))
	return (parentId: string, target: string) => {
		const parent = byId.get(parentId),
			source = byId.get(target)
		if (!parent || !source || parent.selector_id === source.selector_id)
			return target
		const candidates = steps.filter(
			(step) =>
				step.selector_id === parent.selector_id
				&& step.parent_id === parentId
				&& step.step === source.step
				&& step.estate_model_id === source.estate_model_id
				&& step.estate_model === source.estate_model,
		)
		return candidates.length === 1 ? candidates[0]!.id! : target
	}
}
