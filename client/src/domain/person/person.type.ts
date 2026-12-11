export namespace Person {
    export type CreateInput = {
        name: string;
        cpf: string;
        email: string;
        birth_date: string;
    };

    export type Model = CreateInput & {
        id: number;
        created_at: string;
        updated_at: string | null;
        deleted_at: string | null;
    };
}

export function isPeopleList(value: unknown): value is Person.Model[] {
    if (!Array.isArray(value))
        return false;

    const ids = new Set<number>();
    for (const person of value) {
        if (!person || typeof person !== 'object' || !Number.isSafeInteger(person.id)
            || person.id <= 0 || ids.has(person.id) || typeof person.name !== 'string'
            || typeof person.cpf !== 'string' || typeof person.email !== 'string'
            || typeof person.birth_date !== 'string')
            return false;

        ids.add(person.id);
    }

    return true;
}
