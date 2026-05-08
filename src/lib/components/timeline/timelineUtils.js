import edtf, { parse } from 'edtf';

const intervalOpenUnkwnown = 100;

export const getDateFromDateTime = (unix) => {
    const utcDate = new Date(unix);
    return new Date(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        utcDate.getUTCHours(),
        utcDate.getUTCMinutes(),
        utcDate.getUTCSeconds(),
        utcDate.getUTCMilliseconds()
    );
};

export const parseEdtfDate = (event) => {
    const parsed = parse(event.eventDateEdtf);
    const partsedEdtf = edtf(event.eventDateEdtf);
    if (parsed.type === 'Date') {
        return {
            ...parsed,
            valuesParsed: [
                {
                    start: getDateFromDateTime(partsedEdtf.min),
                    end: getDateFromDateTime(partsedEdtf.max)
                }
            ]
        };
    } else if (parsed.type === 'Interval') {
        return {
            ...parsed,
            valuesParsed: [
                {
                    start:
                        partsedEdtf.lower === Infinity
                            ? Infinity
                            : partsedEdtf.lower?.min
                                ? getDateFromDateTime(partsedEdtf.lower?.min)
                                : null,
                    end:
                        partsedEdtf.lower === Infinity
                            ? Infinity
                            : partsedEdtf.lower?.max
                                ? getDateFromDateTime(partsedEdtf.lower?.max)
                                : null
                },
                {
                    start:
                        partsedEdtf.upper === Infinity
                            ? Infinity
                            : partsedEdtf.upper?.min
                                ? getDateFromDateTime(partsedEdtf.upper?.min)
                                : null,
                    end:
                        partsedEdtf.upper === Infinity
                            ? Infinity
                            : partsedEdtf.upper?.max
                                ? getDateFromDateTime(partsedEdtf.upper?.max)
                                : null
                }
            ]
        };
    }
}

export const parseIntervalWidth = (parsedEDTF, xScale) => {
    if (parsedEDTF.type === 'Interval') {
        const start = parsedEDTF.valuesParsed[0];
        const end = parsedEDTF.valuesParsed[1];
        if (start.end && end.start) {
            return {
                width: xScale(end.start) - xScale(start.end),
                type: 'defined',
                position: 'between',
                start: xScale(start.end)
            };
        } else if (start.start === Infinity && start.end === Infinity) {
            return {
                width: intervalOpenUnkwnown,
                type: 'open',
                position: 'start',
                start: xScale(end.start) - intervalOpenUnkwnown
            };
        } else if (end.start === Infinity && end.end === Infinity) {
            return {
                width: intervalOpenUnkwnown,
                type: 'open',
                position: 'end',
                start: xScale(start.end)
            };
        } else if (!start.start && !start.end) {
            return {
                width: intervalOpenUnkwnown,
                type: 'unknown',
                position: 'start',
                start: xScale(end.start) - intervalOpenUnkwnown
            };
        } else if (!end.start && !end.end) {
            return {
                width: intervalOpenUnkwnown,
                type: 'unknown',
                position: 'end',
                start: xScale(start.end)
            };
        } else {
            return false;
        }
    } else {
        return false;
    }
}

export const parseTotalWidth = (parsedEDTF, xScale) => {
    if (parsedEDTF.type === 'Interval') {
        const start = parsedEDTF.valuesParsed[0];
        const end = parsedEDTF.valuesParsed[1];
        if (start.start && end.end) {
            return {
                start: xScale(start.start),
                width: xScale(end.end) - xScale(start.start)
            };
        } else if ((start.start === Infinity || start.start === null) && end.end) {
            return {
                start: xScale(end.start) - intervalOpenUnkwnown,
                width: intervalOpenUnkwnown + (xScale(end.end) - xScale(end.start))

            };
        } else if ((end.start === Infinity || end.start === null) && start.start) {
            return {
                start: xScale(start.start),
                width: intervalOpenUnkwnown + (xScale(start.end) - xScale(start.start))

            };
        }
    } else {
        return {
            start: xScale(parsedEDTF.valuesParsed[0].start),
            width: xScale(parsedEDTF.valuesParsed[0].end) - xScale(parsedEDTF.valuesParsed[0].start)
        }
    }
}