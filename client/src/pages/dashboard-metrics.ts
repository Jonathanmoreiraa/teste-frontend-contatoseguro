import type { Company } from '@domain/company/company.type';
import type { Record } from '@domain/record/record.type';

type DashboardRecord = Pick<Record.Model, 'status' | 'company_id'>;
type DashboardCompany = Pick<Company.Model, 'id' | 'name'>;

export function hasUniqueIds(items: readonly unknown[]): boolean {
    const ids = new Set<number>();

    for (const item of items) {
        if (!item || typeof item !== 'object' || !('id' in item)
            || typeof item.id !== 'number' || !Number.isSafeInteger(item.id)
            || item.id <= 0 || ids.has(item.id))
            return false;

        ids.add(item.id);
    }

    return true;
}

export function countRecords(records: readonly DashboardRecord[]) {
    const byStatus: Record<Record.Status, number> = {
        awaiting_investigation: 0,
        investigation_in_progress: 0,
        resolved: 0,
        archived: 0,
    };
    const byCompany = new Map<number, number>();

    for (const { status, company_id } of records) {
        byStatus[status] += 1;
        byCompany.set(company_id, (byCompany.get(company_id) ?? 0) + 1);
    }

    return { byStatus, byCompany };
}

export function rankCompanies(companies: readonly DashboardCompany[], counts: ReadonlyMap<number, number>) {
    const companyIds = new Set(companies.map(({ id }) => id));
    if ([...counts.keys()].some(id => !companyIds.has(id)))
        return null;

    return companies
        .map(({ id, name }) => ({ id, name, count: counts.get(id) ?? 0 }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR') || a.id - b.id);
}
