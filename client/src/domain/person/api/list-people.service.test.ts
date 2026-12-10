import { Request } from '@domain/@shared/request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listPeople } from './list-people.service';

vi.mock('@domain/@shared/request', () => ({
    Request: {
        get: vi.fn(),
    },
}));

describe('listPeople', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('requests the people collection and returns the API response', async () => {
        const response = { statusCode: 200, data: { people: [] } };
        vi.mocked(Request.get).mockResolvedValue(response);

        await expect(listPeople()).resolves.toBe(response);
        expect(Request.get).toHaveBeenCalledWith('/people');
    });
});
