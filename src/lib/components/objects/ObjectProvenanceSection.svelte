<script>
	import { invalidateAll } from '$app/navigation';
	import { IconLayoutList, IconPilcrow } from '@tabler/icons-svelte';
	import { createTimelineStoreContext } from '$lib/components/timeline/timeline.store.svelte.js';
	import {
		MARGIN,
		OBJECT_PREVIEW_WIDTH,
		parseEdtfDate
	} from '$lib/components/timeline/timelineUtils.js';
	import { deleteObjectEventLink } from '$lib/api/object-events.js';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import DeleteEntityDialog from '$lib/components/shared/DeleteEntityDialog.svelte';
	import ObjectEventLinkDialog from '$lib/components/shared/ObjectEventLinkDialog.svelte';
	import { OBJECT_EVENT_ACTOR_ROLES } from '$lib/config/object-event-actors.js';
	import { getGeneratedObjectEventSentence } from '$lib/utils/event-sentences.js';
	import ObjectEventInfoPanel from './ObjectEventInfoPanel.svelte';
	import ObjectTimelineRow from './ObjectTimelineRow.svelte';

	let { linkedEvents = [], linkedDataError = '', sourceId, projectId, selectOptions } = $props();

	const CARD_WIDTH = 273; // Figma left event card width
	const GAP = 10; // Figma gap between card and bar lane
	const HEADER_LABEL_WIDTH = 265; // Figma "Event" header cell width

	let viewMode = $state('timeline'); // 'timeline' | 'text'
	let expandedId = $state(null);
	let showAddDialog = $state(false);
	let showEditDialog = $state(false);
	let showDeleteDialog = $state(false);
	let selectedLink = $state(null);
	let addDialogKey = $state(0);
	let editDialogKey = $state(0);
	let deleteError = $state('');
	let deleting = $state(false);
	let copyStatus = $state('idle');
	let copyResetTimeoutId = $state(null);

	function getChronologicalTime(link, field) {
		const value = link?.[field];
		const time = value ? new Date(value).getTime() : Number.NaN;
		return Number.isFinite(time) ? time : Number.POSITIVE_INFINITY;
	}

	function compareChronologicalTime(left, right, field) {
		const leftTime = getChronologicalTime(left, field);
		const rightTime = getChronologicalTime(right, field);
		return leftTime === rightTime ? 0 : leftTime < rightTime ? -1 : 1;
	}

	const chronologicalLinkedEvents = $derived.by(() =>
		[...linkedEvents].sort((left, right) => {
			const endDifference = compareChronologicalTime(left, right, 'eventDateFilterEnd');
			if (endDifference !== 0) return endDifference;

			const startDifference = compareChronologicalTime(left, right, 'eventDateFilterStart');
			if (startDifference !== 0) return startDifference;

			return String(left.id).localeCompare(String(right.id));
		})
	);

	// Same timeline store as the interactive view: EDTF-derived domain, D3
	// scaleTime, adaptive ticks. The hidden measuring root is sized so the
	// store's vizViewportWidth equals the visible bar lane width (no zoom/pan).
	const timelineStore = createTimelineStoreContext({
		data: () => [{ id: sourceId, linkedEvents: chronologicalLinkedEvents }]
	});

	let rootEl = $state(null);
	let cardWidth = $state(0);

	const laneWidth = $derived(Math.max(0, cardWidth - CARD_WIDTH - GAP));
	const rootWidth = $derived(laneWidth + OBJECT_PREVIEW_WIDTH + MARGIN * 2);
	const hasDates = $derived(chronologicalLinkedEvents.some((link) => Boolean(parseEdtfDate(link))));

	$effect(() => {
		if (rootEl) {
			timelineStore.root = rootEl;
		}
	});

	const ticks = $derived(timelineStore.scale.ticks(9));
	const tickFormat = $derived(timelineStore.scale.tickFormat(9));

	const textViewParagraph = $derived.by(() => {
		return chronologicalLinkedEvents
			.map((link) => {
				const actorGroups = OBJECT_EVENT_ACTOR_ROLES.map((role) => ({
					key: role.key,
					label: role.label,
					actors: Array.isArray(link?.[role.actorsField]) ? link[role.actorsField] : []
				})).filter((actorGroup) => actorGroup.actors.length > 0);
				return getGeneratedObjectEventSentence({
					type: link.eventType,
					dateEdtf: link.eventDateEdtf,
					locationStart: link.eventLocationStart,
					locationEnd: link.eventLocationEnd,
					actorGroups
				});
			})
			.filter(Boolean)
			.join('\n');
	});

	const textViewRowCount = $derived.by(() =>
		Math.max(textViewParagraph.split('\n').filter(Boolean).length, 15)
	);

	function toggleEvent(linkId) {
		expandedId = expandedId === linkId ? null : linkId;
	}

	function openAddDialog() {
		addDialogKey += 1;
		showAddDialog = true;
	}

	function promptEdit(link) {
		selectedLink = link;
		editDialogKey += 1;
		showEditDialog = true;
	}

	function promptDelete(link) {
		selectedLink = link;
		deleteError = '';
		showDeleteDialog = true;
	}

	async function handleDelete() {
		if (!selectedLink) return;
		deleting = true;
		deleteError = '';

		try {
			await deleteObjectEventLink(selectedLink.id);
			showDeleteDialog = false;
			selectedLink = null;
			await invalidateAll();
		} catch (error) {
			deleteError = error.message || String(error);
		} finally {
			deleting = false;
		}
	}

	async function copyTextViewParagraph() {
		if (!textViewParagraph) {
			return;
		}

		copyStatus = 'copying';

		try {
			await navigator.clipboard.writeText(textViewParagraph);
			copyStatus = 'copied';
		} catch {
			copyStatus = 'error';
		}

		if (copyResetTimeoutId) {
			clearTimeout(copyResetTimeoutId);
		}

		copyResetTimeoutId = setTimeout(() => {
			copyStatus = 'idle';
			copyResetTimeoutId = null;
		}, 1800);
	}
</script>

<div class="d-flex flex-column gap-3">
	<p class="mb-0 small lh-sm text-uppercase text-body" style="letter-spacing: 0.24px;">
		Provenance events
	</p>

	<div class="d-flex align-items-center justify-content-between gap-3">
		<p class="mb-0 small text-body-secondary">
			{chronologicalLinkedEvents.length}
			{chronologicalLinkedEvents.length === 1 ? 'event' : 'events'} connected
		</p>
		<div class="d-inline-flex align-items-center gap-3 flex-shrink-0">
			<div class="btn-group" role="group" aria-label="View mode">
				<button
					type="button"
					class="btn btn-sm {viewMode === 'timeline' ? 'btn-secondary' : 'btn-outline-secondary'}"
					title="Timeline view"
					aria-pressed={viewMode === 'timeline'}
					onclick={() => (viewMode = 'timeline')}
				>
					<IconLayoutList size={16} stroke={1.5} />
				</button>
				<button
					type="button"
					class="btn btn-sm {viewMode === 'text' ? 'btn-secondary' : 'btn-outline-secondary'}"
					title="Text view"
					aria-pressed={viewMode === 'text'}
					onclick={() => (viewMode = 'text')}
				>
					<IconPilcrow size={16} stroke={1.5} />
				</button>
			</div>
			<BaseButton
				class="btn btn-sm btn-primary"
				icon="plus"
				text="Link/add event"
				onClick={openAddDialog}
			/>
		</div>
	</div>

	{#if linkedDataError}
		<div class="alert alert-danger mb-0">{linkedDataError}</div>
	{:else if viewMode === 'text'}
		<div class="d-flex flex-column align-items-start gap-2">
			<textarea
				class="form-control w-100"
				rows={textViewRowCount}
				readonly
				spellcheck="false"
				value={textViewParagraph}
			></textarea>
			<BaseButton
				class="btn btn-sm btn-secondary"
				icon={copyStatus === 'copied' ? 'clipboard-check' : 'clipboard'}
				text={copyStatus === 'copied'
					? 'Copied'
					: copyStatus === 'error'
						? 'Copy failed'
						: 'Copy text'}
				onClick={copyTextViewParagraph}
				disabled={copyStatus === 'copying'}
			/>
		</div>
	{:else if chronologicalLinkedEvents.length === 0}
		<p class="mb-0 text-body-secondary">No linked events found.</p>
	{:else}
		<div
			class="bg-white border border-secondary-subtle rounded overflow-hidden"
			bind:clientWidth={cardWidth}
		>
			<!-- Hidden measuring root: keeps the timeline store's scale identical
			     to the visible bar lane (no zoom or pan controls). -->
			<div
				style="position: absolute; left: -9999px; width: {rootWidth}px; visibility: hidden; pointer-events: none;"
				bind:this={rootEl}
				bind:clientWidth={timelineStore.rootClientWidth}
				aria-hidden="true"
			></div>

			<div class="d-flex align-items-center p-2 bg-secondary-subtle">
				<div
					class="d-flex align-items-center justify-content-start flex-shrink-0"
					style="width: {HEADER_LABEL_WIDTH}px;"
				>
					<span class="small lh-base text-body text-nowrap">Event</span>
				</div>
				<div class="position-relative flex-grow-1 min-w-0" style="height: 12px;">
					{#if hasDates}
						{#each ticks as tick (tick.getTime())}
							<span
								class="position-absolute top-0 translate-middle-x lh-sm text-body text-nowrap"
								style={`left: ${timelineStore.scale(tick)}px; font-size: 10px;`}
							>
								{tickFormat(tick)}
							</span>
						{/each}
					{/if}
				</div>
			</div>

			{#each chronologicalLinkedEvents as link (link.id)}
				<ObjectTimelineRow
					{link}
					expanded={expandedId === link.id}
					onToggle={() => toggleEvent(link.id)}
				/>
				{#if expandedId === link.id}
					<ObjectEventInfoPanel {link} {projectId} onEdit={promptEdit} onRemove={promptDelete} />
				{/if}
			{/each}
		</div>
	{/if}
</div>

{#key addDialogKey}
	<ObjectEventLinkDialog
		bind:open={showAddDialog}
		{projectId}
		{selectOptions}
		fixedObjectId={sourceId}
		allowInlineEventCreate={true}
		onSaved={() => invalidateAll()}
	/>
{/key}

{#key editDialogKey}
	<ObjectEventLinkDialog
		bind:open={showEditDialog}
		{projectId}
		{selectOptions}
		fixedObjectId={sourceId}
		link={selectedLink}
		onSaved={() => {
			selectedLink = null;
			invalidateAll();
		}}
	/>
{/key}

<DeleteEntityDialog
	bind:open={showDeleteDialog}
	singular="Link"
	loading={deleting}
	error={deleteError}
	onConfirm={handleDelete}
	onCancel={() => {
		selectedLink = null;
		showDeleteDialog = false;
	}}
/>
