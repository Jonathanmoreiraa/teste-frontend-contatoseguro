import { Request } from '@domain/@shared/request';
import type { Service } from '@domain/@shared/service.type';

import type { Person } from '../person.type';

type Response = Service.DefaultResponse<{ people: Person.Model[] }> | Service.ExceptionResponse;

export const listPeople = (): Promise<Response> => Request.get('/people');
