<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import BaseModal from '$lib/components/base/BaseModal.svelte';
	import { watch } from 'runed';

	let {
		isOpen = $bindable(false),
		fromValue = '',
		toValue = '',
		onApply = () => {},
		onClear = () => {}
	} = $props();

	let draftDateFrom = $state('');
	let draftDateTo = $state('');

	watch(
		() => isOpen,
		(open, wasOpen) => {
			if (open && !wasOpen) {
				draftDateFrom = String(fromValue ?? '').trim();
				draftDateTo = String(toValue ?? '').trim();
			}
		}
	);

	function handleCancel() {
		isOpen = false;
	}

	function handleClear() {
		onClear();
		isOpen = false;
	}

	function handleApply() {
		onApply({
			eventDateFrom: String(draftDateFrom ?? '').trim(),
			eventDateTo: String(draftDateTo ?? '').trim()
		});
		isOpen = false;
	}
</script>

<BaseModal bind:isOpen size="md">
	{#snippet header()}
		Date Range Filter
	{/snippet}

	{#snippet body()}
		<div class="d-flex flex-column gap-2">
			<div>
				<label class="form-label mb-1" for="modal-event-date-from">From</label>
				<input
					id="modal-event-date-from"
					type="date"
					class="form-control"
					bind:value={draftDateFrom}
				/>
			</div>
			<div>
				<label class="form-label mb-1" for="modal-event-date-to">To</label>
				<input id="modal-event-date-to" type="date" class="form-control" bind:value={draftDateTo} />
			</div>
		</div>
	{/snippet}

	{#snippet actions()}
		<BaseButton class="btn btn-secondary btn-sm" text="Cancel" onClick={handleCancel} />
		<BaseButton class="btn btn-outline-danger btn-sm" text="Clear" onClick={handleClear} />
		<BaseButton class="btn btn-primary btn-sm" text="Apply" onClick={handleApply} />
	{/snippet}
</BaseModal>
