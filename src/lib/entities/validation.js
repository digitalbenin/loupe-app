import { getTableColumns } from 'drizzle-orm';
import { z } from 'zod';

import { getEntityConfig } from '$lib/config/entities.js';
// Schema definitions (not database access) — used to introspect `notNull`
// columns and derive required-field rules. The convention is that `$lib/db/`
// is reached only through `$lib/api/`, with this single documented exception
// for read-only metadata.
import { schema as dbSchema } from '$lib/db/schema.js';
import { validateEdtfValue } from '$lib/utils/edtf.js';

const SYSTEM_FIELDS = new Set(['id', 'projectId', 'createdAt', 'updatedAt']);
const entrySchema = z.object({
	id: z.string().optional(),
	key: z.string().optional(),
	value: z.string().optional()
});

const requiredFieldsByEntity = new Map();

function getEntityTable(entity) {
	return dbSchema[entity] ?? null;
}

function getRequiredFields(entity) {
	if (requiredFieldsByEntity.has(entity)) {
		return requiredFieldsByEntity.get(entity);
	}

	const table = getEntityTable(entity);
	const requiredFields = new Set();

	if (table) {
		for (const [fieldName, column] of Object.entries(getTableColumns(table))) {
			if (column?.notNull && !SYSTEM_FIELDS.has(fieldName)) {
				requiredFields.add(fieldName);
			}
		}
	}

	requiredFieldsByEntity.set(entity, requiredFields);
	return requiredFields;
}

function toTrimmedString(value) {
	return typeof value === 'string' ? value.trim() : '';
}

function hasTextContent(value) {
	return toTrimmedString(value).length > 0;
}

function toUrlList(value) {
	if (Array.isArray(value)) {
		return value.map((entry) => toUrlListEntry(entry)).filter(Boolean);
	}

	if (typeof value === 'string') {
		return value
			.split(/\r?\n/)
			.map((entry) => entry.trim())
			.filter(Boolean);
	}

	if (value && typeof value === 'object') {
		return Object.values(value)
			.map((entry) => toUrlListEntry(entry))
			.filter(Boolean);
	}

	return [];
}

function isUrlField(field) {
	return field.type === 'url' || field.inputType === 'url' || field.validation === 'url';
}

function isFieldRequired(entity, field) {
	if (field.required === false) {
		return false;
	}

	if (field.required === true) {
		return true;
	}

	return getRequiredFields(entity).has(field.name);
}

function toUrlListEntry(entry) {
	if (typeof entry === 'string') {
		return toTrimmedString(entry);
	}

	if (entry && typeof entry === 'object') {
		return toTrimmedString(entry.value);
	}

	return '';
}

function createFieldSchema(entity, field) {
	const required = isFieldRequired(entity, field);
	const allowedOptions = new Set((field.options ?? []).map((option) => option.value));

	if (field.type === 'json') {
		return z.array(entrySchema).superRefine((entries, ctx) => {
			const populatedEntries = entries.filter(
				(entry) => hasTextContent(entry?.key) || hasTextContent(entry?.value)
			);

			if (required && !populatedEntries.length) {
				ctx.addIssue({
					code: 'custom',
					message: 'This field is required.'
				});
			}

			if (field.valueType === 'url') {
				const hasInvalidUrl = populatedEntries.some((entry) => {
					const urlValue = toTrimmedString(entry?.value);
					return urlValue && !URL.canParse(urlValue);
				});

				if (hasInvalidUrl) {
					ctx.addIssue({
						code: 'custom',
						message: 'Enter a valid URL for every populated row.'
					});
				}
			}
		});
	}

	if (field.type === 'edtf-interval') {
		return z.any().superRefine((value, ctx) => {
			const trimmed = toTrimmedString(value);

			if (!trimmed) {
				if (required) {
					ctx.addIssue({
						code: 'custom',
						message: 'This field is required.'
					});
				}
				return;
			}

			const validation = validateEdtfValue(trimmed);
			if (!validation.isValid) {
				ctx.addIssue({
					code: 'custom',
					message: validation.error || 'Enter a valid EDTF value.'
				});
			}
		});
	}

	if (field.type === 'select') {
		return z.any().superRefine((value, ctx) => {
			const trimmed = toTrimmedString(value);

			if (required && !trimmed) {
				ctx.addIssue({
					code: 'custom',
					message: 'This field is required.'
				});
				return;
			}

			if (trimmed && allowedOptions.size > 0 && !allowedOptions.has(trimmed)) {
				ctx.addIssue({
					code: 'custom',
					message: 'Choose a valid option.'
				});
			}
		});
	}

	if (field.type === 'url-list') {
		return z.any().superRefine((value, ctx) => {
			const urlList = toUrlList(value);

			if (required && !urlList.length) {
				ctx.addIssue({
					code: 'custom',
					message: 'This field is required.'
				});
				return;
			}

			const hasInvalidUrl = urlList.some((entry) => !URL.canParse(entry));

			if (hasInvalidUrl) {
				ctx.addIssue({
					code: 'custom',
					message: 'Enter a valid URL for every populated row.'
				});
			}
		});
	}

	return z.any().superRefine((value, ctx) => {
		const trimmed = toTrimmedString(value);

		if (required && !trimmed) {
			ctx.addIssue({
				code: 'custom',
				message: 'This field is required.'
			});
			return;
		}

		if (trimmed && isUrlField(field) && !URL.canParse(trimmed)) {
			ctx.addIssue({
				code: 'custom',
				message: 'Enter a valid URL.'
			});
		}
	});
}

export function isEntityFieldRequired(entity, fieldName) {
	const field = getEntityConfig(entity)?.fields.find((entry) => entry.name === fieldName);

	if (!field) {
		return getRequiredFields(entity).has(fieldName);
	}

	return isFieldRequired(entity, field);
}

export function validateEntityForm(entity, values, config = getEntityConfig(entity)) {
	if (!config) {
		return { fieldErrors: {}, hasErrors: false };
	}

	const fieldErrors = {};

	for (const field of config.fields) {
		if (field.name === 'id' || field.name === 'projectId') {
			continue;
		}

		const fieldSchema = createFieldSchema(entity, field);
		const fieldValue = values?.[field.name] ?? (field.type === 'json' ? [] : '');
		const result = fieldSchema.safeParse(fieldValue);

		if (!result.success) {
			fieldErrors[field.name] = result.error.issues[0]?.message || 'Invalid value.';
		}
	}

	return {
		fieldErrors,
		hasErrors: Object.keys(fieldErrors).length > 0
	};
}

export function assertValidEntityForm(entity, values, config = getEntityConfig(entity)) {
	const validation = validateEntityForm(entity, values, config);

	if (validation.hasErrors) {
		throw new Error(Object.values(validation.fieldErrors)[0]);
	}

	return validation;
}
