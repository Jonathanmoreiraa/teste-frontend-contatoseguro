import { describe, expect, it } from 'vitest';

import type { Involvement } from './involvement.type';
import { isInvolvementList, parseRecordId } from './record-details';

describe('parseRecordId', () => {
    it('accepts a positive integer segment', () => {
        expect(parseRecordId('12')).toBe(12);
    });

    it.each([undefined, '0', '-1', '1e2', '1.2', '9007199254740992'])('rejects %j', value => {
        expect(parseRecordId(value)).toBeNull();
    });
});

describe('isInvolvementList', () => {
    const item: Involvement.Model = { id: 1, record_id: 2, person_id: 3, type: 'witness', person: null };

    it('accepts an empty list with an explicit classification', () => {
        expect(isInvolvementList({ involvements: [], is_anonymous: true }, 2)).toBe(true);
    });

    it('accepts an unavailable associated person without deriving anonymity from roles', () => {
        expect(isInvolvementList({ involvements: [item], is_anonymous: false }, 2)).toBe(true);
    });

    it('rejects bindings from a different record', () => {
        expect(isInvolvementList({ involvements: [item], is_anonymous: false }, 4)).toBe(false);
    });

    it('rejects a missing classification', () => {
        const data = { involvements: [item] } as Involvement.List;
        expect(isInvolvementList(data, 2)).toBe(false);
    });
});
