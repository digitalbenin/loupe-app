const RESET_SIGNAL_KEY = 'db-provenance-tool:storage-reset';

export function publishStorageReset() {
	if (typeof window === 'undefined') {
		return;
	}

	window.localStorage.setItem(
		RESET_SIGNAL_KEY,
		JSON.stringify({
			timestamp: Date.now()
		})
	);
}

export function subscribeToStorageReset(callback) {
	if (typeof window === 'undefined') {
		return () => {};
	}

	const handleStorage = (event) => {
		if (event.key !== RESET_SIGNAL_KEY || !event.newValue) {
			return;
		}

		callback();
	};

	window.addEventListener('storage', handleStorage);

	return () => {
		window.removeEventListener('storage', handleStorage);
	};
}