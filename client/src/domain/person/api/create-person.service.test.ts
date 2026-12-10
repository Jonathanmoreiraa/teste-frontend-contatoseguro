import { Request } from '@domain/@shared/request';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Person } from '../person.type';
import { createPerson } from './create-person.service';

vi.mock('@domain/@shared/request', () => ({
    Request: {
        post: vi.fn(),
    },
}));

describe('createPerson', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('sends the person data to the people endpoint', async () => {
        const input: Person.CreateInput = {
            name: 'Pessoa Fictícia',
            cpf: '00123456789',
            email: 'pessoa@example.com',
            birth_date: '2000-01-02',
        };
        const response = { statusCode: 201, data: { person: { ...input, id: 1 } } };
        vi.mocked(Request.post).mockResolvedValue(response);

        await expect(createPerson(input)).resolves.toBe(response);
        expect(Request.post).toHaveBeenCalledWith('/people', input);
    });
});
