import { describe, expect, it } from 'vitest';

import { countRecords, hasUniqueIds, rankCompanies } from './dashboard-metrics';

describe('hasUniqueIds', () => {
    it('accepts empty collections and distinct positive integer IDs', () => {
        expect(hasUniqueIds([])).toBe(true);
        expect(hasUniqueIds([{ id: 1 }, { id: 2 }])).toBe(true);
    });

    it.each([[null], [{}], [{ id: '1' }], [{ id: 0 }], [{ id: 1 }, { id: 1 }]].map(items => ({ items })))(
        'rejects invalid or duplicate IDs in $items',
        ({ items }) => expect(hasUniqueIds(items)).toBe(false),
    );
});

describe('countRecords', () => {
    it('returns zero for each status and no company counts when the collection is empty', () => {
        expect(countRecords([])).toEqual({
            byStatus: {
                awaiting_investigation: 0,
                investigation_in_progress: 0,
                resolved: 0,
                archived: 0,
            },
            byCompany: new Map(),
        });
    });

    it('counts a distribution concentrated in one status', () => {
        const { byStatus } = countRecords([
            { company_id: 1, status: 'resolved' },
            { company_id: 2, status: 'resolved' },
        ]);

        expect(byStatus).toEqual({
            awaiting_investigation: 0,
            investigation_in_progress: 0,
            resolved: 2,
            archived: 0,
        });
    });

    it('counts every status and groups the same records by company ID', () => {
        const { byStatus, byCompany } = countRecords([
            { company_id: 1, status: 'awaiting_investigation' },
            { company_id: 1, status: 'awaiting_investigation' },
            { company_id: 1, status: 'investigation_in_progress' },
            { company_id: 2, status: 'resolved' },
            { company_id: 2, status: 'archived' },
        ]);

        expect(byStatus).toEqual({
            awaiting_investigation: 2,
            investigation_in_progress: 1,
            resolved: 1,
            archived: 1,
        });
        expect(byCompany).toEqual(new Map([[1, 3], [2, 2]]));
    });
});

describe('rankCompanies', () => {
    it('returns an empty list when both collections are empty', () => {
        expect(rankCompanies([], new Map())).toEqual([]);
    });

    it('preserves distinct IDs and zero counts, sorting ties by name and ID', () => {
        const companies = [
            { id: 4, name: 'Aurora' },
            { id: 3, name: 'Brisa' },
            { id: 2, name: 'Aurora' },
            { id: 1, name: 'Cedro' },
            { id: 5, name: 'Duna' },
            { id: 6, name: 'Aurora' },
        ];
        const counts = new Map([[1, 3], [2, 1], [3, 1], [4, 1]]);

        expect(rankCompanies(companies, counts)).toEqual([
            { id: 1, name: 'Cedro', count: 3 },
            { id: 2, name: 'Aurora', count: 1 },
            { id: 4, name: 'Aurora', count: 1 },
            { id: 3, name: 'Brisa', count: 1 },
            { id: 6, name: 'Aurora', count: 0 },
            { id: 5, name: 'Duna', count: 0 },
        ]);
    });

    it('identifies a record that cannot be associated with a listed company', () => {
        expect(rankCompanies([{ id: 1, name: 'Aurora' }], new Map([[2, 1]]))).toBeNull();
    });
});
