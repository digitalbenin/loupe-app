<script>
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityMentionLink from './EntityMentionLink.svelte';

	let {
		link,
		actorGroups = [],
		projectId,
		detailsOpen = false,
		onToggleDetails = () => {},
		onEdit = () => {},
		onDelete = () => {},
		eventType = '',
		eventIntro,
		eventDatePhrase,
		locationPhrase,
		eventDateLabel,
		eventTypeLabel
	} = $props();

	const actorSentenceParts = $derived(buildActorSentenceParts(eventType, actorGroups));
	const allActors = $derived(getAllActors(actorGroups));
	const isUnknownEvent = $derived(String(eventType ?? '').trim() === 'unknown');

	function getAllActors(groups) {
		const actorsById = new Map();

		for (const group of Array.isArray(groups) ? groups : []) {
			for (const actor of Array.isArray(group?.actors) ? group.actors : []) {
				if (!actor?.id || actorsById.has(actor.id)) {
					continue;
				}

				actorsById.set(actor.id, actor);
			}
		}

		return Array.from(actorsById.values());
	}

	function buildActorSentenceParts(type, groups) {
		const groupsByKey = new Map((Array.isArray(groups) ? groups : []).map((group) => [group.key, group]));

		const templatesByType = {
			auction: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' via ', firstPrefix: ', with ' }
			],
			barter: [
				{ key: 'source', prefix: ', between ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' and ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			bequest: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'catalogued-for-auction': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			collection: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' into ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			collected: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' with ', firstPrefix: ', with ' }
			],
			'field-collected': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' with ', firstPrefix: ', with ' }
			],
			commission: [
				{ key: 'source', prefix: ', commissioned by ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', carried out by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', through ', firstPrefix: ', with ' }
			],
			production: [
				{ key: 'source', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			donation: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			gift: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'promised-gift': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			endowment: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			exchange: [
				{ key: 'source', prefix: ', between ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' and ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			exhibition: [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			fair: [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			'colonial-exhibition': [
				{ key: 'source', prefix: ', with contributions from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', presented by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			inheritance: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			loan: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'long-term-loan': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			'return-of-loan': [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			rental: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			purchase: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			sale: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			transfer: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			restitution: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			recovered: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			rehoused: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' to ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			confiscated: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			looted: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ' by ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			stolen: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			sequestered: [
				{ key: 'source', prefix: ', from ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ' by ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ' through ', firstPrefix: ', with ' }
			],
			celebration: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			ceremony: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			masquerade: [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', organized through ', firstPrefix: ', with ' }
			],
			'sacred-use': [
				{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
				{ key: 'target', prefix: ', for ', firstPrefix: ', with ' },
				{ key: 'intermediate', prefix: ', guided by ', firstPrefix: ', with ' }
			]
		};

		const template = templatesByType[String(type ?? '').trim()] ?? [
			{ key: 'source', prefix: ', with ', firstPrefix: ', with ' },
			{ key: 'target', prefix: ', with ', firstPrefix: ', with ' },
			{ key: 'intermediate', prefix: ', with ', firstPrefix: ', with ' }
		];

		return template.reduce((parts, entry) => {
			const actors = groupsByKey.get(entry.key)?.actors ?? [];
			if (!actors.length) {
				return parts;
			}

			const isFirstVisiblePart = parts.length === 0;
			parts.push({
				prefix: isFirstVisiblePart
					? (entry.key === 'source' ? entry.prefix : (entry.firstPrefix ?? entry.prefix))
					: entry.prefix,
				actors
			});

			return parts;
		}, []);
	}
</script>

<div class="d-flex flex-column flex-lg-row align-items-start gap-2">
	<div class="d-flex align-items-center justify-content-center text-body-secondary fs-5 flex-shrink-0 pt-1">
		<span
			class="drag-handle d-inline-flex align-items-center justify-content-center text-body-secondary flex-shrink-0 user-select-none"
			role="presentation"
			aria-hidden="true"
			draggable="false"
			style="width:1.25rem;cursor:grab"
		>
			<i class="bi bi-grip-vertical pointer-events-none"></i>
		</span>
	</div>

	<div class="d-flex flex-column gap-2 flex-grow-1 min-w-0">
		<div class="d-flex flex-column flex-xl-row align-items-start justify-content-between gap-2">
			<div class="min-w-0 flex-grow-1">
				<div class="fw-bold text-black text-break">
					<EntityMentionLink
						{projectId}
						entity="events"
						id={link.eventId}
						label={link.eventTitle}
						wrap={true}
						variant="text-link"
					/>
				</div>
			</div>

			<div class="d-inline-flex flex-wrap gap-2 flex-shrink-0">
				<BaseButton class="btn btn-sm btn-outline-secondary" icon="pencil" text="Edit" onClick={() => onEdit(link)} />
				<BaseButton class="btn btn-sm btn-outline-danger" icon="trash" text="Delete" onClick={() => onDelete(link)} />
			</div>
		</div>

		<p class="mb-0 fw-normal text-black lh-base text-break">
			{#if isUnknownEvent}
				<span>The object is recorded in connection with </span>
				{#if allActors.length}
					{#each allActors as actor, actorIndex (`${link.id}-unknown-actor-${actor.id}`)}
						{#if actorIndex > 0}<span>, </span>{/if}
						<EntityMentionLink
							{projectId}
							entity="actors"
							id={actor.id}
							label={actor.name}
							variant="inline-code"
						/>
					{/each}
				{:else}
					<span>no named actors</span>
				{/if}
				<span>, {locationPhrase}, dated {eventDatePhrase}.</span>
			{:else}
				{eventIntro}, dated {eventDatePhrase}, {locationPhrase}
				{#if actorSentenceParts.length}
					{#each actorSentenceParts as actorPart, actorPartIndex (`${link.id}-actor-part-${actorPartIndex}`)}
						<span>{actorPart.prefix}</span>
						{#each actorPart.actors as actor, actorIndex (`${link.id}-${actorPartIndex}-${actor.id}`)}
							{#if actorIndex > 0}<span>, </span>{/if}
							<EntityMentionLink
								{projectId}
								entity="actors"
								id={actor.id}
								label={actor.name}
								variant="inline-code"
							/>
						{/each}
					{/each}
				{:else}
					<span>, with no named actors</span>
				{/if}
				.
			{/if}
		</p>

		<details class="mt-0" open={detailsOpen} ontoggle={(event) => onToggleDetails(link.id, event.currentTarget.open)}>
			<summary class="small text-body-secondary">{detailsOpen ? 'hide details' : 'show details'}</summary>
			<div class="d-flex flex-nowrap align-items-start gap-5 overflow-auto border rounded-3 bg-body-tertiary p-2 mt-1">
				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">Date</div>
					<div>{eventDateLabel}</div>
				</div>

				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">Origin</div>
					<div class="text-break">{link.eventLocationStart || '—'}</div>
				</div>

				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">Final Place</div>
					<div class="text-break">{link.eventLocationEnd || '—'}</div>
				</div>

				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">Event Type</div>
					<div class="text-break">{eventTypeLabel}</div>
				</div>

				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">Actors</div>
					<div class="d-flex flex-column align-items-start gap-2">
						{#if actorGroups.length}
							{#each actorGroups as actorGroup (`${link.id}-details-${actorGroup.key}`)}
								<div class="d-flex flex-column align-items-start gap-1">
									<div class="small text-uppercase text-body-secondary fw-semibold">{actorGroup.label}</div>
									<div class="d-flex flex-wrap gap-1">
										{#each actorGroup.actors as actor (`${link.id}-details-${actorGroup.key}-${actor.id}`)}
											<EntityMentionLink
												{projectId}
												entity="actors"
												id={actor.id}
												label={actor.name}
												variant="inline-code"
											/>
										{/each}
									</div>
								</div>
							{/each}
						{:else}
							<span>—</span>
						{/if}
					</div>
				</div>

				<div class="d-flex flex-column gap-1 flex-shrink-0">
					<div class="small fw-bold text-uppercase text-body-secondary">References</div>
					<div class="d-flex flex-wrap gap-1">
						{#if link.references?.length}
							{#each link.references as reference (`${link.id}-details-reference-${reference.id}`)}
								<EntityMentionLink
									{projectId}
									entity="references"
									id={reference.id}
									label={reference.title}
									variant="inline-code"
								/>
							{/each}
						{:else}
							<span>—</span>
						{/if}
					</div>
				</div>
			</div>
		</details>
	</div>
</div>