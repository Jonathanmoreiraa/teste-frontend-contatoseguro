import { type ReactNode, useEffect, useRef, useState } from 'react';

import { Alert, Button, Card, Empty, Skeleton, Statistic, theme, Typography } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import type { Service } from '@domain/@shared/service.type';
import { listCompanies } from '@domain/company/api/list-companies.service';
import type { Company } from '@domain/company/company.type';
import { listPeople } from '@domain/person/api/list-people.service';
import type { Person } from '@domain/person/person.type';
import { listRecords } from '@domain/record/api/list-records.service';
import { type Record, RECORD_STATUS_LABELS } from '@domain/record/record.type';

import { countRecords, hasUniqueIds, rankCompanies } from './dashboard-metrics';

import './Dashboard.css';

type QueryState<Value> = { status: 'loading' | 'error' } | { status: 'ready'; value: Value };

const PAGE_SIZE = 8;
const NUMBER_FORMAT = new Intl.NumberFormat('pt-BR');

function selectCompanies(data: { companies: Company.Model[] }) {
    const companies = data?.companies;
    return Array.isArray(companies) && hasUniqueIds(companies) && companies.every(company => (
        typeof company.name === 'string'
    )) ? companies : null;
}

function selectRecords(data: { records: Record.Model[] }) {
    const records = data?.records;
    return Array.isArray(records) && hasUniqueIds(records) && records.every(record => (
        Number.isSafeInteger(record.company_id) && record.company_id > 0
        && typeof record.status === 'string'
        && Object.prototype.hasOwnProperty.call(RECORD_STATUS_LABELS, record.status)
    )) ? records : null;
}

function selectPeopleTotal(data: { people: Person.Model[] }) {
    return Array.isArray(data?.people) && hasUniqueIds(data.people) ? data.people.length : null;
}

function useDashboardQuery<Data, Value>(
    list: () => Promise<Service.DefaultResponse<Data> | Service.ExceptionResponse>,
    select: (data: Data) => Value | null,
) {
    const [state, setState] = useState<QueryState<Value>>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;

        void list().then(response => {
            if (!active)
                return;

            const value = response && typeof response === 'object'
                && !hasServiceError(response) && response.statusCode === 200
                ? select(response.data)
                : null;

            setState(value === null ? { status: 'error' } : { status: 'ready', value });
        }).catch(() => {
            if (active)
                setState({ status: 'error' });
        });

        return () => { active = false; };
    }, [attempt, list, select]);

    function retry() {
        setState({ status: 'loading' });
        setAttempt(previous => previous + 1);
    }

    return { state, retry };
}

function TotalCard({ title, state, total, onRetry }: {
    title: string;
    state: QueryState<unknown>['status'];
    total: number | undefined;
    onRetry: () => void;
}) {
    const { token } = theme.useToken();
    const focusTarget = useRef<HTMLDivElement>(null);
    const [retried, setRetried] = useState(false);

    return (
        <div ref={focusTarget} tabIndex={-1} role="group" aria-label={title}>
            <Card size="small" aria-busy={state === 'loading'}>
                <Statistic
                    title={<span style={{ color: token.colorTextSecondary }}>{title}</span>}
                    value={total}
                    formatter={() => {
                        if (state === 'loading')
                            return <Skeleton.Input active size="small" />;
                        if (total === undefined)
                            return <Typography.Text style={{ color: token.colorTextSecondary }}>Indisponível</Typography.Text>;
                        return NUMBER_FORMAT.format(total);
                    }}
                />
                {state === 'error' && (
                    <Button
                        className="dashboard-retry"
                        size="small"
                        onClick={() => {
                            focusTarget.current?.focus();
                            setRetried(true);
                            onRetry();
                        }}
                        aria-label={`Tentar novamente: ${title}`}
                    >
                        Tentar novamente
                    </Button>
                )}
            </Card>
            <span className="dashboard-visually-hidden" role="status">
                {retried && (state === 'loading'
                    ? `Carregando ${title.toLowerCase()}.`
                    : `${title}: ${total === undefined ? 'Indisponível' : NUMBER_FORMAT.format(total)}.`)}
            </span>
        </div>
    );
}

function StatusChart({ counts, total }: { counts: ReturnType<typeof countRecords>['byStatus']; total: number }) {
    const { token } = theme.useToken();
    const colors: Record<Record.Status, string> = {
        awaiting_investigation: token.colorWarningText,
        investigation_in_progress: token.colorPrimary,
        resolved: token.colorSuccessText,
        archived: token.colorTextSecondary,
    };
    const statuses = Object.keys(RECORD_STATUS_LABELS) as Record.Status[];
    let offset = 0;

    return (
        <div className="dashboard-status-chart">
            <svg className="dashboard-donut" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                {statuses.map(status => {
                    const count = counts[status];
                    if (count === 0)
                        return null;

                    const share = (count / total) * 100;
                    const segment = (
                        <circle
                            key={status}
                            cx="60"
                            cy="60"
                            r="47"
                            fill="none"
                            stroke={colors[status]}
                            strokeWidth="18"
                            pathLength="100"
                            strokeDasharray={`${share} ${100 - share}`}
                            strokeDashoffset={-offset}
                            transform="rotate(-90 60 60)"
                        />
                    );
                    offset += share;
                    return segment;
                })}
            </svg>
            <ul className="dashboard-chart-list" role="list">
                {statuses.map(status => (
                    <li key={status} className="dashboard-chart-label">
                        <span className="dashboard-legend-swatch" style={{ backgroundColor: colors[status] }} aria-hidden="true" />
                        <span className="dashboard-chart-name">{RECORD_STATUS_LABELS[status]}</span>
                        <strong>{NUMBER_FORMAT.format(counts[status])}</strong>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function CompaniesChart({ companies }: { companies: NonNullable<ReturnType<typeof rankCompanies>> }) {
    const { token } = theme.useToken();
    const [selectedPage, setPage] = useState(1);
    const pageCount = Math.ceil(companies.length / PAGE_SIZE);
    const page = Math.min(selectedPage, pageCount);
    const start = (page - 1) * PAGE_SIZE;
    const maximum = companies[0].count;
    const seenNames = new Set<string>();
    const repeatedNames = new Set<string>();

    for (const { name } of companies) {
        if (seenNames.has(name))
            repeatedNames.add(name);
        seenNames.add(name);
    }

    return (
        <>
            <ul className="dashboard-chart-list dashboard-company-list" role="list">
                {companies.slice(start, start + PAGE_SIZE).map(({ id, name, count }) => (
                    <li key={id}>
                        <div className="dashboard-chart-label">
                            <span className="dashboard-chart-name">{repeatedNames.has(name) ? `${name} (#${id})` : name}</span>
                            <strong>{NUMBER_FORMAT.format(count)}</strong>
                        </div>
                        <div className="dashboard-bar-track" style={{ backgroundColor: token.colorFillSecondary }} aria-hidden="true">
                            <div className="dashboard-bar"
                                style={{ width: `${(count / maximum) * 100}%`, backgroundColor: token.colorPrimary }}
                            />
                        </div>
                    </li>
                ))}
            </ul>
            {companies.length > PAGE_SIZE && (
                <nav className="dashboard-pagination" aria-label="Paginação de relatos por empresa">
                    <Typography.Text style={{ color: token.colorTextSecondary }} aria-live="polite">
                        Empresas {NUMBER_FORMAT.format(start + 1)} a {NUMBER_FORMAT.format(Math.min(start + PAGE_SIZE, companies.length))} de {NUMBER_FORMAT.format(companies.length)}
                    </Typography.Text>
                    <Button
                        size="small"
                        aria-label="Página anterior"
                        aria-disabled={page === 1}
                        onClick={() => { if (page > 1) setPage(page - 1); }}
                    >
                        Anterior
                    </Button>
                    <span aria-current="page">Página {page} de {pageCount}</span>
                    <Button
                        size="small"
                        aria-label="Próxima página"
                        aria-disabled={page === pageCount}
                        onClick={() => { if (page < pageCount) setPage(page + 1); }}
                    >
                        Próxima
                    </Button>
                </nav>
            )}
        </>
    );
}

export function Dashboard() {
    const { token } = theme.useToken();
    const companies = useDashboardQuery(listCompanies, selectCompanies);
    const records = useDashboardQuery(listRecords, selectRecords);
    const people = useDashboardQuery(listPeople, selectPeopleTotal);

    const counts = records.state.status === 'ready' ? countRecords(records.state.value) : null;
    const ranking = counts && companies.state.status === 'ready'
        ? rankCompanies(companies.state.value, counts.byCompany)
        : null;
    const companyChartError = companies.state.status === 'error' || records.state.status === 'error';
    const companyChartLoading = !companyChartError
        && (companies.state.status === 'loading' || records.state.status === 'loading');

    let statusContent: ReactNode;
    if (records.state.status === 'error')
        statusContent = <Alert type="error" showIcon message="Não foi possível carregar os relatos." />;
    else if (records.state.status === 'loading')
        statusContent = <Skeleton active title={false} />;
    else if (records.state.status === 'ready' && counts && records.state.value.length > 0)
        statusContent = <StatusChart counts={counts.byStatus} total={records.state.value.length} />;
    else
        statusContent = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nenhum relato cadastrado." />;

    let companyContent: ReactNode;
    if (companyChartError)
        companyContent = <Alert type="error" showIcon message="Não foi possível carregar os dados de empresas ou relatos." />;
    else if (companyChartLoading)
        companyContent = <Skeleton active title={false} />;
    else if (!ranking)
        companyContent = <Alert type="warning" showIcon message="Há relatos com empresa indisponível. Volte ao Dashboard para consultar os dados novamente." />;
    else if (ranking.length === 0)
        companyContent = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nenhuma empresa cadastrada." />;
    else if (ranking[0].count === 0)
        companyContent = <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nenhum relato cadastrado." />;
    else
        companyContent = <CompaniesChart companies={ranking} />;

    return (
        <div className="dashboard">
            <Typography.Title
                level={1}
                className="dashboard-title"
                style={{ fontSize: token.fontSizeHeading3, lineHeight: token.lineHeightHeading3 }}
            >
                Bem-vindo(a) ao Contato Seguro Slim!
            </Typography.Title>

            <Alert
                type="warning"
                showIcon
                message="Aviso sobre os dados de exemplo"
                description="Os dados cadastrados neste ambiente são meramente ilustrativos e foram gerados para fins de desenvolvimento e teste. Empresas, relatos e demais informações são fictícios. Qualquer semelhança com pessoas, empresas ou situações reais é mera coincidência."
            />

            <section className="dashboard-totals" aria-label="Totais de cadastros">
                <TotalCard
                    title="Empresas"
                    state={companies.state.status}
                    total={companies.state.status === 'ready' ? companies.state.value.length : undefined}
                    onRetry={companies.retry}
                />
                <TotalCard
                    title="Relatos"
                    state={records.state.status}
                    total={records.state.status === 'ready' ? records.state.value.length : undefined}
                    onRetry={records.retry}
                />
                <TotalCard
                    title="Pessoas"
                    state={people.state.status}
                    total={people.state.status === 'ready' ? people.state.value : undefined}
                    onRetry={people.retry}
                />
            </section>

            <div className="dashboard-charts">
                <section aria-labelledby="dashboard-status-title" aria-busy={records.state.status === 'loading'}>
                    <Card size="small" title={<h2 id="dashboard-status-title" className="dashboard-chart-title">Relatos por status</h2>}>
                        {statusContent}
                    </Card>
                </section>
                <section aria-labelledby="dashboard-companies-title" aria-busy={companyChartLoading}>
                    <Card size="small" title={<h2 id="dashboard-companies-title" className="dashboard-chart-title">Relatos por empresa</h2>}>
                        {companyContent}
                    </Card>
                </section>
            </div>
        </div>
    );
}
