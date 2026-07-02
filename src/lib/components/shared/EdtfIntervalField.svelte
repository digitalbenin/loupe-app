<script>
	import { FuzzyDate } from '@edtf-ts/core';
	import BaseToggle from '$lib/components/base/BaseToggle.svelte';
	import {
		buildEdtfIntervalFromModel,
		buildEdtfSingleFromModel,
		canEdtfBoundHaveTime,
		createEmptyEdtfIntervalModel,
		createEmptyEdtfSingleModel,
		parseEdtfValueToModel,
		validateEdtfValue
	} from '$lib/utils/edtf.js';
	import { watch } from 'runed';

	let { id = crypto.randomUUID(), value = $bindable(), showSecondarySummary = false } = $props();

	const precisionOptions = [
		{ value: 'year', label: 'Year' },
		{ value: 'month', label: 'Month' },
		{ value: 'day', label: 'Day' }
	];

	const boundKindOptions = [
		{ value: 'known', label: 'Known date' },
		{ value: 'unknown', label: 'Unknown' },
		{ value: 'open', label: 'Open' }
	];

	const qualifierOptions = [
		{ value: '', label: 'Exact' },
		{ value: '?', label: 'Uncertain' },
		{ value: '~', label: 'Approximate' },
		{ value: '%', label: 'Uncertain and approximate' }
	];

	const monthOptions = [
		{ value: 'XX', label: 'XX · Unknown month' },
		{ value: '01', label: '01 · January' },
		{ value: '02', label: '02 · February' },
		{ value: '03', label: '03 · March' },
		{ value: '04', label: '04 · April' },
		{ value: '05', label: '05 · May' },
		{ value: '06', label: '06 · June' },
		{ value: '07', label: '07 · July' },
		{ value: '08', label: '08 · August' },
		{ value: '09', label: '09 · September' },
		{ value: '10', label: '10 · October' },
		{ value: '11', label: '11 · November' },
		{ value: '12', label: '12 · December' }
	];

	const initialValue = typeof value === 'string' ? value : '';

	let editorMode = $state('guided');
	let valueKind = $state('period');
	let draftValue = $state(initialValue);
	let periodModel = $state(createEmptyEdtfIntervalModel());
	let singleModel = $state(createEmptyEdtfSingleModel());
	let validation = $state(validateEdtfValue(initialValue));
	let unsupportedGuidedValue = $state(false);
	let lastSyncedValue = $state(initialValue);

	const previewValue = $derived(
		validation.isValid ? validation.canonical || '—' : draftValue || '—'
	);
	const secondarySummary = $derived.by(() => {
		if (!showSecondarySummary || !validation.isValid) {
			return '';
		}

		const edtfValue = validation.canonical || draftValue;
		if (!edtfValue) {
			return '';
		}

		try {
			return FuzzyDate.parse(edtfValue).format();
		} catch {
			return '';
		}
	});

	function syncFromValue(nextValue) {
		draftValue = nextValue;
		validation = validateEdtfValue(nextValue);

		const parsed = parseEdtfValueToModel(nextValue);
		unsupportedGuidedValue = Boolean(nextValue?.trim()) && !parsed.supported;

		if (parsed.supported) {
			valueKind = parsed.kind;
			periodModel = parsed.models.period;
			singleModel = parsed.models.single;
			if (editorMode !== 'raw' || !nextValue?.trim()) {
				editorMode = 'guided';
			}
		} else if (nextValue?.trim()) {
			editorMode = 'raw';
		} else {
			valueKind = 'period';
			periodModel = createEmptyEdtfIntervalModel();
			singleModel = createEmptyEdtfSingleModel();
			editorMode = 'guided';
		}

		lastSyncedValue = nextValue;
	}

	function updateValue(nextValue) {
		draftValue = nextValue;
		value = nextValue;
		validation = validateEdtfValue(nextValue);
		lastSyncedValue = nextValue;
	}

	function normalizeKnownBound(bound) {
		if (bound.kind !== 'known') {
			return;
		}

		if (!bound.precision) {
			bound.precision = 'day';
		}

		if (!bound.month) {
			bound.month = '01';
		}

		if (!bound.day) {
			bound.day = '01';
		}

		if (bound.precision !== 'day') {
			bound.day = '01';
		}

		if (bound.precision === 'year') {
			bound.month = '01';
		}

		if (bound.month === 'XX' && bound.precision === 'day') {
			bound.day = 'XX';
		}
	}

	function updateGuidedValue() {
		if (valueKind === 'single') {
			if (!canEdtfBoundHaveTime(singleModel.date)) {
				singleModel.timeEnabled = false;
				singleModel.timeValue = '00:00:00';
			}

			updateValue(buildEdtfSingleFromModel(singleModel, { partial: true }));
			return;
		}

		updateValue(buildEdtfIntervalFromModel(periodModel, { partial: true }));
	}

	function canChooseSingleDateTime(bound) {
		return Boolean(
			bound &&
			bound.kind === 'known' &&
			bound.precision === 'day' &&
			bound.qualifier === '' &&
			bound.month &&
			bound.month !== 'XX' &&
			bound.day &&
			bound.day !== 'XX'
		);
	}

	function switchMode(nextMode) {
		if (nextMode === 'guided' && unsupportedGuidedValue) {
			valueKind = 'period';
			periodModel = createEmptyEdtfIntervalModel();
			singleModel = createEmptyEdtfSingleModel();
			unsupportedGuidedValue = false;
			updateValue('');
		}

		editorMode = nextMode;
	}

	function switchValueKind(nextKind) {
		valueKind = nextKind;
		updateGuidedValue();
	}

	syncFromValue(initialValue);

	watch(
		() => value,
		(nextValue) => {
			const normalized = typeof nextValue === 'string' ? nextValue : '';
			if (normalized !== lastSyncedValue) {
				syncFromValue(normalized);
			}
		}
	);
</script>

<div class="vstack gap-3">
	<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
		<div class="d-flex flex-wrap align-items-center gap-4">
			<div class="d-flex align-items-center gap-2" aria-label="EDTF editor mode">
				<BaseToggle
					id={`${id}-editor-mode`}
					value={editorMode === 'guided'}
					label="Guided input"
					labelPosition="right"
					onChange={(event) => switchMode(event.currentTarget.checked ? 'guided' : 'raw')}
				/>
			</div>

			{#if editorMode === 'guided'}
				<div
					class="btn-group btn-group-sm w-auto align-self-start"
					role="group"
					aria-label="EDTF value kind"
				>
					<button
						type="button"
						class={`btn ${valueKind === 'single' ? 'btn-primary' : 'btn-outline-secondary'}`}
						onclick={() => switchValueKind('single')}
					>
						Single Date
					</button>
					<button
						type="button"
						class={`btn ${valueKind === 'period' ? 'btn-primary' : 'btn-outline-secondary'}`}
						onclick={() => switchValueKind('period')}
					>
						Period
					</button>
				</div>
			{/if}
		</div>

		<div class="small text-body-secondary">
			<div>{validation.isValid ? validation.summary : 'Valid EDTF required'}</div>
			{#if secondarySummary}
				<div>{secondarySummary}</div>
			{/if}
		</div>
	</div>

	{#if editorMode === 'guided'}
		<div class={valueKind === 'single' ? 'row g-0' : ''}>
			<div class={valueKind === 'single' ? 'col-12 col-md-6' : ''}>
				<div class="border rounded-3 p-3 bg-body-tertiary">
					{#if valueKind === 'single'}
						{@const bound = singleModel.date}
						<div class="row g-3">
							<div class="col-12">
								<label class="form-label small text-body-secondary" for={`${id}-single-precision`}
									>Precision</label
								>
								<select
									id={`${id}-single-precision`}
									class="form-select"
									bind:value={bound.precision}
									onchange={() => {
										normalizeKnownBound(bound);
										updateGuidedValue();
									}}
								>
									{#each precisionOptions as option (option.value)}
										<option value={option.value}>{option.label}</option>
									{/each}
								</select>
							</div>

							<div
								class={bound.precision === 'year'
									? 'col-12'
									: bound.precision === 'month'
										? 'col-12 col-md-6'
										: 'col-12 col-md-4'}
							>
								<label class="form-label small text-body-secondary" for={`${id}-single-year`}
									>Year</label
								>
								<input
									id={`${id}-single-year`}
									class="form-control"
									value={bound.year}
									placeholder={bound.precision === 'year' ? '1985, 201X, or 20XX' : '1985 or -1985'}
									oninput={(event) => {
										bound.year = event.currentTarget.value;
										updateGuidedValue();
									}}
								/>
							</div>

							{#if bound.precision === 'month' || bound.precision === 'day'}
								<div class={bound.precision === 'month' ? 'col-12 col-md-6' : 'col-12 col-md-4'}>
									<label class="form-label small text-body-secondary" for={`${id}-single-month`}
										>Month</label
									>
									<select
										id={`${id}-single-month`}
										class="form-select"
										bind:value={bound.month}
										onchange={() => {
											normalizeKnownBound(bound);
											updateGuidedValue();
										}}
									>
										{#each monthOptions as option (option.value)}
											<option value={option.value}>{option.label}</option>
										{/each}
									</select>
								</div>
							{/if}

							{#if bound.precision === 'day'}
								<div class="col-12 col-md-4">
									<label class="form-label small text-body-secondary" for={`${id}-single-day`}
										>Day</label
									>
									<input
										id={`${id}-single-day`}
										class="form-control"
										value={bound.day}
										placeholder="DD or XX"
										maxlength="2"
										inputmode="numeric"
										disabled={bound.month === 'XX'}
										oninput={(event) => {
											bound.day = event.currentTarget.value;
											updateGuidedValue();
										}}
									/>
								</div>
							{/if}

							<div class="col-12">
								<label class="form-label small text-body-secondary" for={`${id}-single-qualifier`}
									>Qualifier</label
								>
								<select
									id={`${id}-single-qualifier`}
									class="form-select"
									bind:value={bound.qualifier}
									onchange={updateGuidedValue}
								>
									{#each qualifierOptions as option (option.value)}
										<option value={option.value}>{option.label}</option>
									{/each}
								</select>
							</div>

							<div class="col-12">
								<div class="form-check">
									<input
										id={`${id}-single-time-enabled`}
										type="checkbox"
										class="form-check-input"
										checked={singleModel.timeEnabled}
										disabled={!canChooseSingleDateTime(bound)}
										onchange={(event) => {
											singleModel.timeEnabled = event.currentTarget.checked;
											updateGuidedValue();
										}}
									/>
									<label class="form-check-label" for={`${id}-single-time-enabled`}
										>Include time</label
									>
								</div>
								<div class="form-text">
									{canEdtfBoundHaveTime(bound)
										? ''
										: canChooseSingleDateTime(bound)
											? ''
											: 'Time is available only for exact single dates with day precision.'}
								</div>
							</div>

							{#if singleModel.timeEnabled && canEdtfBoundHaveTime(bound)}
								<div class="col-12 col-md-4">
									<label class="form-label small text-body-secondary" for={`${id}-single-time`}
										>Time</label
									>
									<input
										id={`${id}-single-time`}
										type="time"
										class="form-control"
										step="1"
										value={singleModel.timeValue}
										oninput={(event) => {
											singleModel.timeValue = event.currentTarget.value;
											updateGuidedValue();
										}}
									/>
								</div>
							{/if}
						</div>
					{:else}
						<div class="row g-3">
							{#each ['start', 'end'] as position (position)}
								{@const bound = periodModel[position]}
								<fieldset class="col-12 col-lg-6">
									<legend class="h6 mb-3 text-capitalize">{position} bound</legend>
									<div class="vstack gap-2">
										<div>
											<label
												class="form-label small text-body-secondary"
												for={`${id}-${position}-kind`}>Type</label
											>
											<select
												id={`${id}-${position}-kind`}
												class="form-select"
												bind:value={bound.kind}
												onchange={() => {
													normalizeKnownBound(bound);
													updateGuidedValue();
												}}
											>
												{#each boundKindOptions as option (option.value)}
													<option value={option.value}>{option.label}</option>
												{/each}
											</select>
										</div>

										{#if bound.kind === 'known'}
											<div class="row g-2">
												<div class="col-12">
													<label
														class="form-label small text-body-secondary"
														for={`${id}-${position}-precision`}>Precision</label
													>
													<select
														id={`${id}-${position}-precision`}
														class="form-select"
														bind:value={bound.precision}
														onchange={() => {
															normalizeKnownBound(bound);
															updateGuidedValue();
														}}
													>
														{#each precisionOptions as option (option.value)}
															<option value={option.value}>{option.label}</option>
														{/each}
													</select>
												</div>

												<div
													class={bound.precision === 'year'
														? 'col-12'
														: bound.precision === 'month'
															? 'col-12 col-md-6'
															: 'col-12 col-md-4'}
												>
													<label
														class="form-label small text-body-secondary"
														for={`${id}-${position}-year`}>Year</label
													>
													<input
														id={`${id}-${position}-year`}
														class="form-control"
														value={bound.year}
														placeholder={bound.precision === 'year'
															? '1985, 201X, or 20XX'
															: '1985 or -1985'}
														oninput={(event) => {
															bound.year = event.currentTarget.value;
															updateGuidedValue();
														}}
													/>
												</div>

												{#if bound.precision === 'month' || bound.precision === 'day'}
													<div
														class={bound.precision === 'month'
															? 'col-12 col-md-6'
															: 'col-12 col-md-4'}
													>
														<label
															class="form-label small text-body-secondary"
															for={`${id}-${position}-month`}>Month</label
														>
														<select
															id={`${id}-${position}-month`}
															class="form-select"
															bind:value={bound.month}
															onchange={() => {
																normalizeKnownBound(bound);
																updateGuidedValue();
															}}
														>
															{#each monthOptions as option (option.value)}
																<option value={option.value}>{option.label}</option>
															{/each}
														</select>
													</div>
												{/if}

												{#if bound.precision === 'day'}
													<div class="col-12 col-md-4">
														<label
															class="form-label small text-body-secondary"
															for={`${id}-${position}-day`}>Day</label
														>
														<input
															id={`${id}-${position}-day`}
															class="form-control"
															value={bound.day}
															placeholder="DD or XX"
															maxlength="2"
															inputmode="numeric"
															disabled={bound.month === 'XX'}
															oninput={(event) => {
																bound.day = event.currentTarget.value;
																updateGuidedValue();
															}}
														/>
													</div>
												{/if}

												<div class="col-12">
													<label
														class="form-label small text-body-secondary"
														for={`${id}-${position}-qualifier`}>Qualifier</label
													>
													<select
														id={`${id}-${position}-qualifier`}
														class="form-select"
														bind:value={bound.qualifier}
														onchange={updateGuidedValue}
													>
														{#each qualifierOptions as option (option.value)}
															<option value={option.value}>{option.label}</option>
														{/each}
													</select>
												</div>
											</div>
										{/if}
									</div>
								</fieldset>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		</div>

		<div class="border rounded-3 p-3">
			<div class="small text-body-secondary mb-1">Stored EDTF value</div>
			<div class="font-monospace">{previewValue}</div>
		</div>
	{:else}
		<div class="vstack gap-2">
			<input
				{id}
				type="text"
				class="form-control font-monospace"
				placeholder="1985/1986"
				value={draftValue}
				oninput={(event) => updateValue(event.currentTarget.value)}
			/>

			{#if unsupportedGuidedValue}
				<div
					class="small text-warning-emphasis bg-warning-subtle border border-warning-subtle rounded-3 p-2"
				>
					This value stays in raw mode because it cannot be mapped back into the guided editor.
				</div>
			{/if}
		</div>
	{/if}

	{#if validation.error}
		<div class="small text-danger">{validation.error}</div>
	{/if}
</div>
