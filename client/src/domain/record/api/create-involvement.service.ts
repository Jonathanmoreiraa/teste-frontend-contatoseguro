import { Request } from '@domain/@shared/request';
import type { Service } from '@domain/@shared/service.type';

import type { Involvement } from '../involvement.type';

type CreatedInvolvement = Omit<Involvement.Model, 'person'>;
type Response = Service.DefaultResponse<{ involvement: CreatedInvolvement }> | Service.ExceptionResponse;

export const createInvolvement = (recordId: number, input: Involvement.CreateInput): Promise<Response> =>
    Request.post(`/records/${recordId}/involvements`, { person_id: input.person_id, type: input.type });
