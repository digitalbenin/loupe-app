import { getContext, setContext } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

export function createTimelineArrowsStoreContext(params) {
	if (!params) params = {};
	if (!params.id?.()) throw new Error('Missing required param: id');

	const map = new SvelteMap();
	// Initialize visibility map from data array
	let data = $state(params.data?.() || []);

	$effect(() => {
		if (params.data) data = params.data();
	});

	data.forEach((item) => {
		const reactiveValue = $state({ current: false, direction: null });
		map.set(item.id, reactiveValue);
	});

	const context = {
		set data(newData) {
			data = newData;
			// Update the map with new data, preserving existing visibility states
			data.forEach((item) => {
				if (!map.has(item.id)) {
					const reactiveValue = $state({ current: false, direction: null });
					map.set(item.id, reactiveValue);
				}
			});
		},
		get items() {
			return map;
		},

		// Crucial: Use $state() on values for deep reactivity
		addItem: (key, props = { current: false, direction: null }) => {
			const reactiveValue = $state(props);
			map.set(key, reactiveValue);
		},

		updateValue: (key, prop, newValue) => {
			const item = map.get(key);
			if (item) item[prop] = newValue;
		}
	};
	const KEY = `timelineArrowsStore-${params.id?.()}`;
	setContext(KEY, context);
	return context;
}

export function getTimelineArrowsStoreContext(id) {
	if (!id) throw new Error('Missing required param: id');
	const KEY = `timelineArrowsStore-${id}`;
	return getContext(KEY);
}
