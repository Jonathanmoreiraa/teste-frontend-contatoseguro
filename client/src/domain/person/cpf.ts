export function formatCpfInput(value: string, previousValue = ''): string {
    const cpf = value.trim().replace(/\D/g, '');

    if (cpf.length > 11)
        return previousValue;

    const first = cpf.slice(0, 3);
    const second = cpf.slice(3, 6);
    const third = cpf.slice(6, 9);
    const last = cpf.slice(9);

    return first + (second ? `.${second}` : '') + (third ? `.${third}` : '') + (last ? `-${last}` : '');
}

export function normalizeCpf(value: string): string | null {
    const cpf = value.trim();

    if (/^\d{11}$/.test(cpf))
        return cpf;

    if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(cpf))
        return cpf.replace(/[.-]/g, '');

    return null;
}

export function maskCpfForDisplay(value: string): string | null {
    const cpf = normalizeCpf(value);
    return cpf ? `***.***.*${cpf.slice(-4, -2)}-${cpf.slice(-2)}` : null;
}
