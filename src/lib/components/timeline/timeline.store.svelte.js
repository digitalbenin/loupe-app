
import { getContext, setContext } from 'svelte';
import edtf, { parse } from 'edtf';
import { mapEDTF } from '$lib/utils/timeline.js';
import { scaleTime } from 'd3-scale';
import { extent } from 'd3-array';

const KEY = 'timelineStore';

export function createTimelineStoreContext(params) {
    let data = $state(params.data || []);
    let pixelsPerYear = $state(params.pixelsPerYear || 5);
    let selected = $state();
    let simpleView = $state(true);
    let root = $state();
    let rootScrollLeft = $state();
    let rootRect = $state()

    const min = $derived(
        data
            .map((row) =>
                row.linkedEvents
                    .map((event) => mapEDTF(edtf(event.eventDateEdtf)).beginOfTheBegin)
                    .filter(Boolean)
            )
            .flat()
    );
    const max = $derived(
        data
            .map((row) =>
                row.linkedEvents
                    .map((event) => mapEDTF(edtf(event.eventDateEdtf)).endOfTheEnd)
                    .filter(Boolean)
            )
            .flat()
    );
    const domain = $derived(extent([...min, ...max]));
    const maxRange = $derived(
        (domain[1]?.getFullYear() - domain[0]?.getFullYear()) * pixelsPerYear
    );
    const range = $derived([0, maxRange]);
    const scale = $derived(
        scaleTime().domain(domain).range(range)
    );

    const context = {
        // Getters and setters for reactive state
        get data() { return data; },
        set data(value) { data = value; },
        get pixelsPerYear() { return pixelsPerYear; },
        set pixelsPerYear(value) { pixelsPerYear = value; },
        get selected() { return selected; },
        set selected(value) { selected = value; },
        get simpleView() { return simpleView; },
        set simpleView(value) { simpleView = value; },
        get root() { return root; },
        set root(value) { root = value; },
        get rootScrollLeft() { return rootScrollLeft; },
        set rootScrollLeft(value) { rootScrollLeft = value; },
        get rootRect() { return rootRect; },
        set rootRect(value) { rootRect = value; },


        // Derived values
        get scale() { return scale; },
        get range() { return range; },
        get domain() { return domain; },


    };

    setContext(KEY, context);
    return context;
}

export function getTimelineStoreContext() {
    return getContext(KEY);
}