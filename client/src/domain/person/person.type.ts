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
