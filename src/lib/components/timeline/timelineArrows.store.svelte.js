import { getContext, setContext } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { watch } from 'runed';

export function createTimelineArrowsStoreContext(params) {
	if (!params) params = {};
	if (!params.id?.()) throw new Error('Missing required param: id');

	const map = new SvelteMap();
	let data = $state(params.data?.() || []);

	data.forEach((item) => {
		const reactiveValue = $state({ current: false, direction: null, element: null });
		map.set(item.id, reactiveValue);
	});

	watch(() => params.data?.() ?? [], (newData) => {
		data = newData;
	});

	const context = {
		set data(newData) {
			data = newData;
			const newIds = new Set(data.map((item) => item.id));

			for (const [key] of map) {
				if (!newIds.has(key)) {
					map.delete(key);
				}
			}

			data.forEach((item) => {
				if (!map.has(item.id)) {
					const reactiveValue = $state({ current: false, direction: null, element: null });
					map.set(item.id, reactiveValue);
				}
			});
		},
		get items() {
			return map;
		},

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
