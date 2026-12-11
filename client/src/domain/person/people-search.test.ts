import { describe, expect, it } from 'vitest';

import { maskCpfForDisplay } from './cpf';
import { filterPeople } from './people-search';

const people = [
    { id: 1, name: 'Ana Lima', cpf: '01234567890' },
    { id: 2, name: 'Ana Lima', cpf: '11233334455' },
    { id: 3, name: 'Ana Lima', cpf: '222.333.478-90' },
    { id: 4, name: 'João Silva', cpf: '33344455566' },
];

describe('filterPeople', () => {
    it('busca por parte do nome sem distinguir maiúsculas ou acentos', () => {
        expect(filterPeople(people, '  JOAO ')).toEqual([people[3]]);
        expect(filterPeople(people, 'lima')).toEqual(people.slice(0, 3));
    });

    it.each(['01234567890', '012.345.678-90'])('busca CPF com zero à esquerda: %s', term => {
        expect(filterPeople(people, term)).toEqual([people[0]]);
    });

    it('normaliza também o CPF recebido da API', () => {
        expect(filterPeople(people, '22233347890')).toEqual([people[2]]);
    });

    it('refina os resultados à medida que os dígitos iniciais são digitados', () => {
        expect(filterPeople(people, '0')).toEqual([people[0]]);
        expect(filterPeople(people, '222.')).toEqual([people[2]]);
        expect(filterPeople(people, '222.333.4')).toEqual([people[2]]);
        expect(filterPeople(people, '2223334')).toEqual([people[2]]);
        expect(filterPeople(people, '112')).toEqual([people[1]]);
    });

    it('mantém todas as correspondências que começam com o mesmo prefixo', () => {
        const samePrefix = { id: 5, name: 'Ana Lima', cpf: '01234567891' };
        const collection = [...people, samePrefix];
        expect(filterPeople(collection, '012.345.678-9')).toEqual([people[0], samePrefix]);
        expect(filterPeople(collection, '012.345.678-90')).toEqual([people[0]]);
    });

    it.each(['Maria', '7890', '99999999999', '012345678900'])('retorna lista vazia sem correspondência: %s', term => {
        expect(filterPeople(people, term)).toEqual([]);
    });

    it('mantém a coleção quando o termo está vazio', () => {
        expect(filterPeople(people, ' ')).toEqual(people);
    });
});

describe('máscara de CPF no seletor', () => {
    it('mantém somente quatro dígitos visíveis também para nomes únicos', () => {
        expect(people.map(person => maskCpfForDisplay(person.cpf))).toEqual([
            '***.***.*78-90', '***.***.*44-55', '***.***.*78-90', '***.***.*55-66',
        ]);
    });

    it('mantém a busca exata para homônimos com máscaras iguais', () => {
        expect(filterPeople(people, '222.333.478-90')).toEqual([people[2]]);
    });

    it('omite a máscara quando o CPF é inválido', () => {
        expect(maskCpfForDisplay('123456789')).toBe(null);
    });
});
