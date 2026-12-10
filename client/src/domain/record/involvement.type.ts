export namespace Involvement {
    export type Type = 'whistleblower' | 'witness' | 'victim' | 'denounced';

    export type CreateInput = {
        person_id: number;
        type: Type;
    };

    export type Model = CreateInput & {
        id: number;
        record_id: number;
        person: { id: number; name: string } | null;
    };

    export type List = {
        involvements: Model[];
        is_anonymous: boolean;
    };
}

export const INVOLVEMENT_LABELS: Record<Involvement.Type, string> = {
    whistleblower: 'Relatante',
    witness: 'Testemunha',
    victim: 'Vítima',
    denounced: 'Denunciado',
};

export function isInvolvementType(value: unknown): value is Involvement.Type {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(INVOLVEMENT_LABELS, value);
}
