import { Request } from '@domain/@shared/request';
import type { Service } from '@domain/@shared/service.type';

import type { Person } from '../person.type';

type Response = Service.DefaultResponse<{ person: Person.Model }> | Service.ExceptionResponse;

export const updatePerson = (id: Person.Model['id'], input: Person.CreateInput): Promise<Response> =>
    Request.put(`/people/${id}`, input);
