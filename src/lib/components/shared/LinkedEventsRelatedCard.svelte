<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityMentionLink from '$lib/components/shared/EntityMentionLink.svelte';

	let {
		entityType,
		link,
		actorGroups = [],
		projectId,
		onEdit = () => {},
		onDelete = () => {}
	} = $props();
</script>

<div class="row g-3 align-items-start">
	<div class="col-12 col-lg-4">
		<div class="d-flex flex-column gap-2 min-w-0">
			<div class="small fw-bold text-uppercase text-body-secondary">Object</div>
			<div class="min-w-0">
				{#if link.object}
					<EntityMentionLink
						{projectId}
						entity="objects"
						id={link.object.id}
						label={link.object.title}
						media={link.object.media ?? []}
						showThumbnail={true}
						thumbnailSize={28}
						truncate={true}
					/>
				{:else}
					<span>—</span>
				{/if}
			</div>
		</div>
	</div>

	<div class="col-12 col-lg-4">
		<div class="d-flex flex-column gap-2 min-w-0">
			<div class="small fw-bold text-uppercase text-body-secondary">Event</div>
			<div class="min-w-0">
				<EntityMentionLink
					{projectId}
					entity="events"
					id={link.eventId}
					label={link.eventTitle}
					truncate={true}
				/>
			</div>
		</div>
	</div>

	{#if entityType !== 'actors'}
		<div class="col-12 col-lg-4">
			<div class="d-flex flex-column gap-2 min-w-0">
				<div class="small fw-bold text-uppercase text-body-secondary">Actors</div>
				<div class="d-flex flex-column align-items-start gap-1 min-w-0">
					{#if actorGroups.length}
						{#each actorGroups as actorGroup (`${link.id}-${actorGroup.key}`)}
							<div class="d-flex flex-column align-items-start gap-1 min-w-0">
								<div class="small text-uppercase text-body-secondary fw-semibold">
									{actorGroup.label}
								</div>
								{#each actorGroup.actors as actor (`${link.id}-${actorGroup.key}-${actor.id}`)}
									<EntityMentionLink
										{projectId}
										entity="actors"
										id={actor.id}
										label={actor.name}
										truncate={true}
									/>
								{/each}
							</div>
						{/each}
					{:else}
						<span>—</span>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	{#if entityType !== 'references'}
		<div class="col-12 col-lg-6">
			<div class="d-flex flex-column gap-2 min-w-0">
				<div class="small fw-bold text-uppercase text-body-secondary">References</div>
				<div class="d-flex flex-column align-items-start gap-1 min-w-0">
					{#if link.references?.length}
						{#each link.references as reference (`${link.id}-${reference.id}`)}
							<EntityMentionLink
								{projectId}
								entity="references"
								id={reference.id}
								label={reference.title}
								media={reference.media ?? []}
								showThumbnail={true}
								thumbnailSize={28}
								truncate={true}
							/>
						{/each}
					{:else}
						<span>—</span>
					{/if}
				</div>
			</div>
		</div>
	{/if}

	<div class="col-12 col-lg-6">
		<div class="d-flex flex-column gap-2 min-w-0">
			<div class="small fw-bold text-uppercase text-body-secondary">Notes</div>
			<div class="text-break">{link.notes ?? '—'}</div>
		</div>
	</div>

	<div class="col-12 d-flex flex-column gap-2 align-items-start align-items-lg-end">
		<div class="small fw-bold text-uppercase text-body-secondary">Actions</div>
		<div class="d-inline-flex flex-wrap gap-2 justify-content-start justify-content-lg-end">
			<BaseButton
				class="btn btn-sm btn-outline-secondary"
				icon="pencil"
				text="Edit"
				onClick={() => onEdit(link)}
			/>
			<BaseButton
				class="btn btn-sm btn-outline-danger"
				icon="trash"
				text="Delete"
				onClick={() => onDelete(link)}
			/>
		</div>
	</div>
</div>
