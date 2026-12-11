import { Request } from '@domain/@shared/request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Person } from '../person.type';
import { updatePerson } from './update-person.service';

vi.mock('@domain/@shared/request', () => ({
    Request: { put: vi.fn() },
}));

const input: Person.CreateInput = {
    name: 'Pessoa Fictícia',
    cpf: '00123456789',
    email: 'pessoa@example.com',
    birth_date: '2000-01-02',
};

describe('updatePerson', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('sends the four fields to the selected ID and returns the saved person', async () => {
        const response = { statusCode: 200, data: { person: { ...input, id: 7 } } };
        vi.mocked(Request.put).mockResolvedValue(response);

        await expect(updatePerson(7, input)).resolves.toBe(response);
        expect(Request.put).toHaveBeenCalledExactlyOnceWith('/people/7', input);
    });

    it('returns a CPF conflict without retrying the request', async () => {
        const response = { statusCode: 409, error: { type: 'Conflict', description: 'CPF already registered' } };
        vi.mocked(Request.put).mockResolvedValue(response);

        await expect(updatePerson(7, input)).resolves.toBe(response);
        expect(Request.put).toHaveBeenCalledExactlyOnceWith('/people/7', input);
    });
});
