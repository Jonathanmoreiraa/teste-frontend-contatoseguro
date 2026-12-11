import { normalizeCpf } from './cpf';
import type { Person } from './person.type';

type SearchablePerson = Pick<Person.Model, 'id' | 'name' | 'cpf'>;

function normalizeName(name: string): string {
    return name.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
}

export function filterPeople<T extends SearchablePerson>(people: T[], term: string): T[] {
    const name = normalizeName(term);
    if (!name)
        return people;

    const cpf = /^\d[\d.-]*$/.test(name) ? name.replace(/[.-]/g, '') : null;
    return people.filter(person => cpf
        ? normalizeCpf(person.cpf)?.startsWith(cpf)
        : normalizeName(person.name).includes(name));
}
