/**
 * Provenance sentence grammar
 * ----------------------------------------------------
 * Turns a structured provenance event (category + actors + locations)
 * into a human-readable sentence.
 *
 * Input shape:
 * {
 *   category: "gift",
 *   actors: [
 *     { name: "Moor, Ralph Denham Rayment", type: "source" },
 *     { name: "Moor, Adrienne", type: "target" }
 *   ],
 *   locationStart: "Lagos",   // optional
 *   locationEnd: "London"     // optional
 * }
 */

// ---------------------------------------------------------------
// 1. CATEGORY GRAMMAR TABLE
// ---------------------------------------------------------------
// Each category defines:
//   - subject: what the sentence's grammatical subject is ("object" by default,
//              can be overridden, e.g. Inheritance flips subject to target)
//   - verb: the passive-voice verb phrase after "was"
//   - clauses: ordered list of {role, prep} pairs. role can be:
//       'source' | 'target' | 'intermediary' | 'locationStart' | 'locationEnd'
//     Clauses are silently dropped if that role has no data.
//
// Note: for roles you expect to occasionally hold multiple actors
// (e.g. two joint donors), values are auto-joined ("A and B", "A, B and C").

export const categoryList = [
    { title: 'Auction', value: 'auction', category: 'change' },
    { title: 'Barter', value: 'barter', category: 'change' },
    { title: 'Bequest', value: 'bequest', category: 'change' },
    { title: 'Catalogued for auction', value: 'catalogued-for-auction', category: 'display' },
    { title: 'Celebration', value: 'celebration', category: 'display' },
    { title: 'Ceremony', value: 'ceremony', category: 'display' },
    { title: 'Collected', value: 'collected', category: 'change' },
    { title: 'Collection', value: 'collection', category: 'display' },
    { title: 'Colonial exhibition', value: 'colonial-exhibition', category: 'display' },
    { title: 'Commission', value: 'commission', category: 'production' },
    { title: 'Confiscation', value: 'confiscated', category: 'loss' },
    { title: 'Damage', value: 'damage', category: 'loss' },
    { title: 'Destruction', value: 'destroyed', category: 'loss' },
    { title: 'Donation', value: 'donation', category: 'change' },
    { title: 'Endowment', value: 'endowment', category: 'change' },
    { title: 'Exchange', value: 'exchange', category: 'change' },
    { title: 'Exhibition', value: 'exhibition', category: 'display' },
    { title: 'Fair', value: 'fair', category: 'display' },
    { title: 'Field collection', value: 'field-collected', category: 'change' },
    { title: 'Gift', value: 'gift', category: 'change' },
    { title: 'Inheritance', value: 'inheritance', category: 'change' },
    { title: 'Loan', value: 'loan', category: 'display' },
    { title: 'Long-term loan', value: 'long-term-loan', category: 'display' },
    { title: 'Loot', value: 'looted', category: 'loss' },
    { title: 'Loss', value: 'lost', category: 'loss' },
    { title: 'Masquerade', value: 'masquerade', category: 'display' },
    { title: 'Production', value: 'production', category: 'production' },
    { title: 'Promise of gift', value: 'promised-gift', category: 'display' },
    { title: 'Purchase', value: 'purchase', category: 'change' },
    { title: 'Rental', value: 'rental', category: 'display' },
    { title: 'Recovery', value: 'recovered', category: 'change' },
    { title: 'Rehousing', value: 'rehoused', category: 'display' },
    { title: 'Restitution', value: 'restitution', category: 'restitution' },
    { title: 'Return of loan', value: 'return-of-loan', category: 'display' },
    { title: 'Sacred use', value: 'sacred-use', category: 'display' },
    { title: 'Sale', value: 'sale', category: 'change' },
    { title: 'Sequester', value: 'sequestered', category: 'display' },
    { title: 'Theft', value: 'stolen', category: 'loss' },
    { title: 'Transfer', value: 'transfer', category: 'display' },
    { title: 'Unknown', value: 'unknown', category: 'unknown' }
];

const CATEGORY_GRAMMAR = {
    auction: {
        verb: 'put for auction',
        clauses: [
            { role: 'target', prep: 'and acquired by' },
            { role: 'source', prep: 'by' }
        ],
        locationMode: 'static'
    },
    barter: {
        verb: 'bartered',
        clauses: [
            { role: 'source', prep: 'between' },
            { role: 'target', prep: 'and' }
        ],
        locationMode: 'movement'
    },
    bequest: {
        verb: 'bequeathed',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    'catalogued-for-auction': {
        verb: 'catalogued for auction',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    celebration: {
        verb: 'used in a celebration',
        clauses: [{ role: 'source', prep: 'involving' }],
        locationMode: 'static'
    },
    ceremony: {
        verb: 'used in a ceremony',
        clauses: [{ role: 'source', prep: 'involving' }],
        locationMode: 'static'
    },
    collected: {
        verb: 'collected',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    collection: {
        verb: 'part of the collection of',
        clauses: [{ role: 'source', prep: '' }],
        locationMode: 'static'
    },
    'colonial-exhibition': {
        verb: 'exhibited at a colonial exhibition',
        clauses: [{ role: 'source', prep: 'presented by' }],
        locationMode: 'static'
    },
    commission: {
        verb: 'commissioned',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'by' }
        ],
        locationMode: 'static'
    },
    confiscated: {
        verb: 'confiscated',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'by' }
        ],
        locationMode: 'movement'
    },
    damage: { verb: 'damaged', clauses: [{ role: 'source', prep: 'by' }], locationMode: 'static' },
    destroyed: {
        verb: 'destroyed',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    donation: {
        verb: 'donated',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    endowment: {
        verb: 'endowed',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    exchange: {
        verb: 'exchanged',
        clauses: [
            { role: 'source', prep: 'between' },
            { role: 'target', prep: 'and' }
        ],
        locationMode: 'movement'
    },
    exhibition: {
        verb: 'exhibited',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static',
        locationPrep: 'at'
    },
    fair: {
        verb: 'presented at a fair',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    'field-collected': {
        verb: 'collected in the field',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    gift: {
        verb: 'given as a gift',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    inheritance: {
        verb: 'inherited',
        clauses: [
            { role: 'target', prep: 'by' },
            { role: 'source', prep: 'from' }
        ],
        locationMode: 'movement'
    },
    loan: {
        verb: 'loaned',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    'long-term-loan': {
        verb: 'placed on long-term loan',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    looted: {
        verb: 'looted',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'by' }
        ],
        locationMode: 'movement'
    },
    lost: { verb: 'lost', clauses: [{ role: 'source', prep: 'by' }], locationMode: 'static' },
    masquerade: {
        verb: 'used in a masquerade',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    production: {
        verb: 'produced',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    'promised-gift': {
        verb: 'promised as a gift',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    purchase: {
        verb: 'purchased',
        clauses: [
            { role: 'target', prep: 'by' },
            { role: 'source', prep: 'from' }
        ],
        locationMode: 'movement'
    },
    rental: {
        verb: 'rented',
        clauses: [
            { role: 'target', prep: 'by' },
            { role: 'source', prep: 'from' }
        ],
        locationMode: 'movement'
    },
    recovered: {
        verb: 'recovered',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    rehoused: {
        verb: 'rehoused',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'destination'
    },
    restitution: {
        verb: 'restituted',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    'return-of-loan': {
        verb: 'returned',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    'sacred-use': {
        verb: 'used for sacred purposes',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    sale: {
        verb: 'sold',
        clauses: [
            { role: 'source', prep: 'by' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    },
    sequestered: {
        verb: 'sequestered',
        clauses: [{ role: 'source', prep: 'by' }],
        locationMode: 'static'
    },
    stolen: {
        verb: 'stolen',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'by' }
        ],
        locationMode: 'movement'
    },
    transfer: {
        verb: 'transferred',
        clauses: [
            { role: 'source', prep: 'from' },
            { role: 'target', prep: 'to' }
        ],
        locationMode: 'movement'
    }
    // "unknown" is handled separately, not looked up here.
};

// Intermediary is appended the same way for any category, if present
// and not already explicitly placed in that category's clause list.
const INTERMEDIARY_CLAUSE = {
    role: 'intermediary',
    prep: 'through'
};

// ---------------------------------------------------------------
// 2. HELPERS
// ---------------------------------------------------------------

function getName(value) {
    return typeof value === 'string' ? value : value.name;
}

function joinNames(names) {
    const normalizedNames = names.map(getName);
    if (normalizedNames.length === 0) return null;
    if (normalizedNames.length === 1) return normalizedNames[0];
    if (normalizedNames.length === 2) return `${normalizedNames[0]} and ${normalizedNames[1]}`;
    return `${normalizedNames.slice(0, -1).join(', ')} and ${normalizedNames[normalizedNames.length - 1]}`;
}

function pushText(parts, text) {
    if (!text) return;
    const lastPart = parts[parts.length - 1];
    if (lastPart && lastPart.type === 'text') {
        lastPart.text += text;
        return;
    }

    parts.push({ type: 'text', text });
}

function groupActorsByRole(actors = []) {
    const groups = { source: [], target: [], intermediary: [] };
    for (const actor of actors) {
        if (groups[actor.type]) groups[actor.type].push(actor);
    }
    return groups;
}

function joinActorParts(
    parts,
    actors,
    role
) {
    if (actors.length === 0) return;

    actors.forEach((actor, index) => {
        if (index > 0) {
            parts.push({
                type: 'text',
                text: index === actors.length - 1 ? ' and ' : ', '
            });
        }

        parts.push({
            type: 'actor',
            text: actor.name,
            role,
            index,
            slug: actor.slug,
            _type: actor._type
        });
    });
}

export function buildProvenanceSentenceParts({
    category,
    actors = [],
    locationStart,
    locationEnd
}) {
    const parts = [];
    const roles = groupActorsByRole(actors);
    const values = {
        source: joinNames(roles.source),
        target: joinNames(roles.target),
        intermediary: joinNames(roles.intermediary)
    };

    if (category === 'unknown') {
        pushText(parts, 'The object');
        if (actors.length) {
            pushText(parts, ' is known to have come into contact with ');
            const unknownClauses = [
                { role: 'source' },
                { role: 'target', prep: 'and later with' },
                { role: 'intermediary', prep: 'through' }
            ];
            let isFirstClause = true;
            for (const clause of unknownClauses) {
                const roleActors = roles[clause.role];
                if (!roleActors.length) continue;
                if (!isFirstClause) pushText(parts, clause.prep ? ` ${clause.prep} ` : ' and ');
                isFirstClause = false;
                joinActorParts(parts, roleActors, clause.role);
            }
        } else {
            pushText(parts, ' has an unknown provenance event');
        }

        // if (locationStart && locationEnd && locationStart === locationEnd) {
        // 	pushText(parts, `, in ${locationStart}`);
        // } else if (locationStart && locationEnd) {
        // 	pushText(parts, `, in ${locationStart} and later ${locationEnd}`);
        // } else if (locationStart) {
        // 	pushText(parts, `, in ${locationStart}`);
        // } else if (locationEnd) {
        // 	pushText(parts, `, later in ${locationEnd}`);
        // }

        pushText(parts, '.');
        return parts;
    }

    const grammar = CATEGORY_GRAMMAR[category];
    if (!grammar) {
        pushText(parts, `The object has an event of type "${category}" with no grammar rule defined.`);
        return parts;
    }

    const clauses = [...grammar.clauses];
    if (values.intermediary && !clauses.some((c) => c.role === 'intermediary')) {
        clauses.push(INTERMEDIARY_CLAUSE);
    }

    pushText(parts, `The object was ${grammar.verb}`);
    for (const clause of clauses) {
        const roleActors = roles[clause.role] ?? [];
        if (!roleActors.length) continue;
        pushText(parts, clause.prep ? ` ${clause.prep} ` : ' ');
        joinActorParts(parts, roleActors, clause.role);
    }

    // pushText(parts, buildLocationPhrase(grammar, locationStart, locationEnd));
    pushText(parts, '.');

    return parts;
}

/**
 * Builds the trailing location phrase (including its own leading space)
 * based on the category's locationMode, handling the case where
 * locationStart and locationEnd are the same place.
 */
function buildLocationPhrase(
    { locationMode, locationPrep = 'in' },
    locationStart,
    locationEnd
) {
    if (locationMode === 'none') return '';
    if (!locationStart && !locationEnd) return '';

    const sameLocation = !!locationStart && !!locationEnd && locationStart === locationEnd;

    if (locationMode === 'destination') {
        const place = locationEnd || locationStart;
        return place ? ` ${locationPrep} ${place}` : '';
    }

    if (locationMode === 'movement') {
        if (sameLocation) return ` ${locationPrep} ${locationStart}`;
        if (locationStart && locationEnd) return ` from ${locationStart} to ${locationEnd}`;
        if (locationStart) return ` from ${locationStart}`;
        return ` with its destination in ${locationEnd}`;
    }

    // locationMode === "static"
    if (sameLocation || (locationStart && !locationEnd)) {
        return ` ${locationPrep} ${locationStart}`;
    }
    if (!locationStart && locationEnd) {
        return ` ${locationPrep} ${locationEnd}`;
    }
    return ` ${locationPrep} ${locationStart}, later moved to ${locationEnd}`;
}

// ---------------------------------------------------------------
// 3. SENTENCE BUILDER
// ---------------------------------------------------------------

export function generateProvenanceSentence({
    category,
    actors = [],
    locationStart,
    locationEnd
}) {
    return buildProvenanceSentenceParts({ category, actors, locationStart, locationEnd })
        .map((part) => part.text)
        .join('');
}
