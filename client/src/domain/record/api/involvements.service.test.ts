import { Request } from '@domain/@shared/request';
import { describe, expect, it, vi } from 'vitest';

import { createInvolvement } from './create-involvement.service';
import { listInvolvements } from './list-involvements.service';

vi.mock('@domain/@shared/request', () => ({
    Request: { get: vi.fn(), post: vi.fn() },
}));

describe('involvement services', () => {
    it('requests the list and classification for the selected record', async () => {
        const response = { statusCode: 200, data: { involvements: [], is_anonymous: true } };
        vi.mocked(Request.get).mockResolvedValue(response);

        await expect(listInvolvements(12)).resolves.toBe(response);
        expect(Request.get).toHaveBeenCalledWith('/records/12/involvements');
    });

    it('sends only the person and role and preserves an API conflict', async () => {
        const response = { statusCode: 409, error: { type: 'Conflict', description: 'Person already involved in this record' } };
        vi.mocked(Request.post).mockResolvedValue(response);

        await expect(createInvolvement(12, { person_id: 3, type: 'witness' })).resolves.toBe(response);
        expect(Request.post).toHaveBeenCalledWith('/records/12/involvements', { person_id: 3, type: 'witness' });
    });
});
