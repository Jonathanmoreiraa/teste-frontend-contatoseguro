import { describe, expect, it } from 'vitest';

import { formatCpfInput, normalizeCpf } from './cpf';

describe('formatCpfInput', () => {
    it.each([
        ['012', '012'],
        ['0123', '012.3'],
        ['0123456', '012.345.6'],
        ['0123456789', '012.345.678-9'],
        ['01234567890', '012.345.678-90'],
    ])('formats %j as %j', (value, expected) => {
        expect(formatCpfInput(value)).toBe(expected);
    });

    it('removes letters and formats the remaining digits', () => {
        expect(formatCpfInput('01a2b34567890')).toBe('012.345.678-90');
    });

    it('accepts a pasted CPF with separators', () => {
        expect(formatCpfInput('012.345.678-90')).toBe('012.345.678-90');
    });

    it('keeps the previous value when input exceeds eleven digits', () => {
        expect(formatCpfInput('012345678901', '012.345.678-90')).toBe('012.345.678-90');
    });
});

describe('normalizeCpf', () => {
    it.each(['01234567890', '012.345.678-90', '  012.345.678-90  '])(
        'normalizes %j and preserves the leading zero',
        value => expect(normalizeCpf(value)).toBe('01234567890'),
    );

    it.each(['', '0123456789', '012345678901', '012.345.678-9a', '012-345-678.90', '012 345 678 90'])(
        'rejects %j',
        value => expect(normalizeCpf(value)).toBeNull(),
    );
});
