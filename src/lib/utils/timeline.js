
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

export const mapEDTF = (edtf) => {
    if (!edtf) {
        return null;
    }
    //edtf.type in production gives odd values
    if (edtf.lower || edtf.upper) {
        const timespan = {
            ...(edtf.lower?.min && { beginOfTheBegin: getDateFromDateTime(edtf.lower?.min) }),
            ...(edtf.lower?.max && { endOfTheBegin: getDateFromDateTime(edtf.lower?.max) }),
            ...(edtf.upper?.min && { beginOfTheEnd: getDateFromDateTime(edtf.upper?.min) }),
            ...(edtf.upper?.max && { endOfTheEnd: getDateFromDateTime(edtf.upper?.max) })
        };
        // console.log('returning: ', timespan)
        return timespan;
    }

    const timespan = {
        ...(edtf.min && edtf.min != edtf.max && { beginOfTheBegin: getDateFromDateTime(edtf.min) }),
        ...(edtf.min && edtf.min === edtf.max && { date: getDateFromDateTime(edtf.min) }),
        ...(edtf.max && edtf.min != edtf.max && { endOfTheEnd: getDateFromDateTime(edtf.max) })
    };
    // console.log('returning', timespan)
    return timespan;
}