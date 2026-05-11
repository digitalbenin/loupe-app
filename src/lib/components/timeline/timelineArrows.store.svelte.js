
import { getContext, setContext } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';


export function createTimelineArrowsStoreContext(params) {
    if (!params) params = {};
    if (!params.id) throw new Error('Missing required param: id');

    const map = new SvelteMap();
    // Initialize visibility map from data array
    let data = $state(params.data || []);
    data.forEach(item => {
            const reactiveValue = $state({current:false}); 
      map.set(item.id, reactiveValue);
    });


    const context = {
    set data (newData) {
            data = newData
            // Update the map with new data, preserving existing visibility states
            data.forEach(item => {
                if (!map.has(item.id)) {
                    const reactiveValue = $state({current:false}); 
                    map.set(item.id, reactiveValue);
                }
            });
        },
    get items() { return map; },
    
    // Crucial: Use $state() on values for deep reactivity
    addItem: (key, data) => {
      const reactiveValue = $state({current:data}); 
      map.set(key, reactiveValue);
    },
    
    updateValue: (key, newValue) => {
      const item = map.get(key);
      if (item)  item.current = newValue;
    }
    }
    const KEY = `timelineArrowsStore-${params.id}`;
    setContext(KEY, context);
    return context;
}

export function getTimelineArrowsStoreContext(id) {
    if (!id) throw new Error('Missing required param: id');
    const KEY = `timelineArrowsStore-${id}`;
    return getContext(KEY);
}


// export function createMapStore() {
//   // Initialize the reactive Map
//   const map = new SvelteMap();

//   // Functional API to interact with the map
//   const store = {
//     get items() { return map; },
    
//     // Crucial: Use $state() on values for deep reactivity
//     addItem: (key, data) => {
//       const reactiveValue = $state(data); 
//       map.set(key, reactiveValue);
//     },
    
//     updateValue: (key, property, newValue) => {
//       const item = map.get(key);
//       if (item) item[property] = newValue;
//     }
//   };

//   setContext(MAP_KEY, store);
//   return store;
// }

// export function useMapStore() {
//   return getContext(MAP_KEY);
// }