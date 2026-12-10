import { type Involvement, isInvolvementType } from './involvement.type';

export function parseRecordId(value: string | undefined): number | null {
    if (!value || !/^\d+$/.test(value))
        return null;

    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function isInvolvementList(data: Involvement.List | undefined, recordId: number): data is Involvement.List {
    return typeof data?.is_anonymous === 'boolean'
        && Array.isArray(data.involvements)
        && data.involvements.every(item => item && item.record_id === recordId
            && Number.isSafeInteger(item.id) && Number.isSafeInteger(item.person_id)
            && isInvolvementType(item.type)
            && (item.person === null || (item.person?.id === item.person_id && typeof item.person.name === 'string')));
}
