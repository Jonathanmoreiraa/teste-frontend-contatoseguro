import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { Alert, Button, Card, Col, ConfigProvider, Divider, Empty, Flex, Grid, Row, Spin, Table, type TableColumnsType, Tag, theme, Typography } from 'antd';

import { AlignLeftOutlined, ArrowLeftOutlined, BankOutlined, ClockCircleOutlined, EyeInvisibleOutlined, FileTextOutlined, LinkOutlined, QuestionCircleOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { hasServiceError } from '@domain/@shared/service.helper';
import { findRecord } from '@domain/record/api/find-record.service';
import { listInvolvements } from '@domain/record/api/list-involvements.service';
import { InvolvementForm } from '@domain/record/components/InvolvementForm';
import { type Involvement, INVOLVEMENT_LABELS } from '@domain/record/involvement.type';
import { type Record, RECORD_STATUS_LABELS } from '@domain/record/record.type';
import { isInvolvementList, parseRecordId } from '@domain/record/record-details';

import './RecordDetails.css';

const ROLE_COLORS: Record<Involvement.Type, string> = {
    whistleblower: 'blue',
    witness: 'purple',
    victim: 'orange',
    denounced: 'red',
};

const STATUS_COLORS: Record<Record.Status, string | undefined> = {
    awaiting_investigation: 'gold',
    investigation_in_progress: 'blue',
    resolved: 'green',
    archived: undefined,
};

const INVOLVEMENT_COLUMNS: TableColumnsType<Involvement.Model> = [
    {
        title: 'Nome',
        key: 'name',
        render: (_, item) => <span style={{ overflowWrap: 'anywhere' }}>{item.person?.name ?? 'Pessoa indisponível'}</span>,
    },
    {
        title: 'Tipo de envolvimento',
        key: 'type',
        render: (_, item) => <Tag color={ROLE_COLORS[item.type]}>{INVOLVEMENT_LABELS[item.type]}</Tag>,
    },
];

type ReadState<T> =
    | { status: 'loading' | 'error' | 'not-found' }
    | { status: 'ready'; data: T };

async function readRecord(id: number): Promise<ReadState<Record.Model>> {
    const response = await findRecord(id);
    if (!response || typeof response !== 'object')
        return { status: 'error' };

    if (hasServiceError(response))
        return { status: !(response instanceof Error) && response.statusCode === 404 ? 'not-found' : 'error' };

    return response.statusCode === 200 && response.data?.record?.id === id
        ? { status: 'ready', data: response.data.record }
        : { status: 'error' };
}

async function readInvolvements(id: number): Promise<ReadState<Involvement.List>> {
    const response = await listInvolvements(id);
    if (!response || typeof response !== 'object')
        return { status: 'error' };

    if (hasServiceError(response))
        return { status: !(response instanceof Error) && response.statusCode === 404 ? 'not-found' : 'error' };

    return response.statusCode === 200 && isInvolvementList(response.data, id)
        ? { status: 'ready', data: response.data }
        : { status: 'error' };
}

function useDetailRead<T>(id: number, read: (id: number) => Promise<ReadState<T>>) {
    const [state, setState] = useState<ReadState<T>>({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        void read(id).then(
            result => { if (active) setState(result); },
            () => { if (active) setState({ status: 'error' }); },
        );
        return () => { active = false; };
    }, [attempt, id, read]);

    const retry = () => {
        setState({ status: 'loading' });
        setAttempt(current => current + 1);
    };

    return { state, retry, setState };
}

export function RecordDetails() {
    const id = parseRecordId(useParams().id);
    const { token } = theme.useToken();

    return (
        <Flex className="record-details" vertical gap={24}>
            <Link to="/records" style={{ alignSelf: 'flex-start', color: token.colorPrimary }}>
                <ArrowLeftOutlined aria-hidden /> Voltar para relatos
            </Link>
            {id === null
                ? <Alert type="warning" showIcon message="Relato indisponível. O identificador é inválido." />
                : <RecordDetailsContent key={id} id={id} />}
        </Flex>
    );
}

function RecordDetailsContent({ id }: { id: number }) {
    const { token } = theme.useToken();
    const { lg, sm } = Grid.useBreakpoint();
    const stackHeading = lg === false;
    const record = useDetailRead(id, readRecord);
    const involved = useDetailRead(id, readInvolvements);
    const [notice, setNotice] = useState<'saved' | 'conflict'>();
    const cardStyle = { boxShadow: token.boxShadowTertiary, minWidth: 0 };
    const cardStyles = sm === false ? { body: { padding: token.paddingSM } } : undefined;

    if (record.state.status === 'not-found' || involved.state.status === 'not-found')
        return (
            <Alert type="warning" showIcon message="Relato indisponível."
                description={notice === 'saved' ? 'A API confirmou a gravação do vínculo antes de o relato ficar indisponível.' : undefined} />
        );

    return (
        <>
            {record.state.status === 'loading' && <Spin tip="Carregando relato"><div aria-busy="true" style={{ minHeight: 48 }} /></Spin>}
            {record.state.status === 'error' && (
                <Alert type="error" showIcon message="Não foi possível carregar o relato."
                    action={<Button onClick={record.retry}>Tentar novamente</Button>} />
            )}
            {record.state.status === 'ready' && (
                <Card styles={cardStyles} style={{ ...cardStyle, borderInlineStart: `3px solid ${token.colorPrimary}` }}>
                    <Flex align="flex-start" justify="space-between" wrap="wrap" gap={16}>
                        <Flex vertical={stackHeading} align={stackHeading ? 'flex-start' : 'center'}
                            gap={stackHeading ? 8 : 16} style={{ flex: '1 1 240px', minWidth: 0 }}>
                            <Flex align="center" justify="center" style={{
                                width: sm === false ? 36 : 52, height: sm === false ? 36 : 52,
                                flexShrink: 0, background: token.colorPrimaryBg,
                                color: token.colorPrimary, borderRadius: token.borderRadiusLG, fontSize: 24,
                            }}>
                                <FileTextOutlined aria-hidden />
                            </Flex>
                            <div style={{ minWidth: 0 }}>
                                <Typography.Text type="secondary">Relato #{id}</Typography.Text>
                                <Typography.Title level={2} style={{ margin: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>
                                    {record.state.data.title}
                                </Typography.Title>
                            </div>
                        </Flex>
                        <span role="status">
                            {involved.state.status === 'ready'
                                ? <Tag color={involved.state.data.is_anonymous ? undefined : 'blue'}
                                    icon={involved.state.data.is_anonymous ? <EyeInvisibleOutlined /> : <UserOutlined />}>
                                    {involved.state.data.is_anonymous ? 'Anônimo' : 'Identificado'}
                                </Tag>
                                : <Tag icon={<QuestionCircleOutlined />}>
                                    {involved.state.status === 'loading' ? 'Consultando anonimato…' : 'Indisponível'}
                                </Tag>}
                        </span>
                    </Flex>
                    <Divider />
                    <Row gutter={[32, 16]}>
                        <Col xs={24} sm={12}>
                            <Flex align="center" gap={12}>
                                <BankOutlined aria-hidden style={{ color: token.colorTextSecondary, fontSize: 20 }} />
                                <Flex vertical gap={4}>
                                    <Typography.Text type="secondary">Empresa</Typography.Text>
                                    <Typography.Text strong>Empresa #{record.state.data.company_id}</Typography.Text>
                                </Flex>
                            </Flex>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Flex align="center" gap={12}>
                                <ClockCircleOutlined aria-hidden style={{ color: token.colorTextSecondary, fontSize: 20 }} />
                                <Flex vertical gap={4} align="flex-start">
                                    <Typography.Text type="secondary">Situação</Typography.Text>
                                    <Tag style={{ whiteSpace: 'normal' }} color={STATUS_COLORS[record.state.data.status]}>{RECORD_STATUS_LABELS[record.state.data.status]}</Tag>
                                </Flex>
                            </Flex>
                        </Col>
                    </Row>
                    <Divider />
                    <Flex align="flex-start" gap={12}>
                        <AlignLeftOutlined aria-hidden style={{ color: token.colorTextSecondary, fontSize: 20, marginTop: 2 }} />
                        <Flex vertical gap={4} style={{ minWidth: 0 }}>
                            <Typography.Text type="secondary">Descrição</Typography.Text>
                            <Typography.Paragraph style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0 }}>
                                {record.state.data.description}
                            </Typography.Paragraph>
                        </Flex>
                    </Flex>
                </Card>
            )}
            <section aria-labelledby="involved-heading" aria-busy={involved.state.status === 'loading'}>
                <Card styles={cardStyles} style={cardStyle}>
                    <Flex vertical gap={16}>
                        <Flex align="center" justify="space-between" wrap="wrap" gap="small">
                            <Typography.Title id="involved-heading" level={3} style={{ margin: 0 }}>
                                <TeamOutlined aria-hidden style={{ color: token.colorTextSecondary, marginInlineEnd: 12 }} />Envolvidos
                            </Typography.Title>
                            {involved.state.status === 'ready' && (
                                <Tag style={{ marginInlineEnd: 0 }}>
                                    {involved.state.data.involvements.length} {involved.state.data.involvements.length === 1 ? 'pessoa' : 'pessoas'}
                                </Tag>
                            )}
                        </Flex>
                        {notice === 'saved' && involved.state.status !== 'error' && (
                            <Alert type="success" showIcon message="Pessoa vinculada com sucesso." />
                        )}
                        {notice === 'conflict' && involved.state.status === 'ready' && (
                            <Alert type="warning" showIcon message="O vínculo anterior foi recusado por duplicidade."
                                description="Confira os papéis atualizados antes de selecionar outra pessoa." />
                        )}
                        {involved.state.status === 'loading' && <Spin tip="Carregando envolvidos"><div style={{ minHeight: 48 }} /></Spin>}
                        {involved.state.status === 'error' && (
                            <Alert type={notice ? 'warning' : 'error'} showIcon
                                message={notice === 'conflict'
                                    ? 'Esta pessoa já está vinculada ao relato. Atualize os envolvidos antes de tentar novamente.'
                                    : notice === 'saved'
                                        ? 'O vínculo foi salvo. A atualização da lista e da classificação está pendente.'
                                        : 'Não foi possível carregar os envolvidos.'}
                                action={<Button onClick={involved.retry}>Consultar novamente</Button>} />
                        )}
                        {involved.state.status === 'ready' && (
                            <ConfigProvider theme={{ components: { Table: { headerBg: token.colorFillQuaternary } } }}>
                                <Table<Involvement.Model>
                                    dataSource={involved.state.data.involvements}
                                    columns={INVOLVEMENT_COLUMNS}
                                    rowKey="id"
                                    pagination={false}
                                    scroll={{ x: 300 }}
                                    size="small"
                                    bordered
                                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nenhuma pessoa vinculada." /> }}
                                />
                            </ConfigProvider>
                        )}
                    </Flex>
                </Card>
            </section>
            {record.state.status === 'ready' && (
                <section aria-labelledby="link-person-heading">
                    <Card styles={cardStyles} style={cardStyle}>
                        <Typography.Title id="link-person-heading" level={3} style={{ margin: 0 }}>
                            <LinkOutlined aria-hidden style={{ color: token.colorTextSecondary, marginInlineEnd: 12 }} />Vincular pessoa
                        </Typography.Title>
                        <Typography.Paragraph type="secondary" style={{ marginTop: 4, marginBottom: 24 }}>
                            Selecione uma pessoa e seu tipo de envolvimento neste relato.
                        </Typography.Paragraph>
                        <InvolvementForm
                            recordId={id}
                            involvements={involved.state.status === 'ready' ? involved.state.data.involvements : undefined}
                            onAttempt={() => setNotice(undefined)}
                            onSaved={() => {
                                setNotice('saved');
                                involved.retry();
                            }}
                            onConflict={() => {
                                setNotice('conflict');
                                involved.setState({ status: 'error' });
                            }}
                            onRecordUnavailable={() => record.setState({ status: 'not-found' })}
                            onRefreshInvolvements={involved.retry}
                        />
                    </Card>
                </section>
            )}
        </>
    );
}
