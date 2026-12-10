import { useEffect, useState } from 'react';

import { Alert, Button, Flex, type TableColumnsType, Typography } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import { Table } from '@domain/@shared/Table';
import { listPeople } from '@domain/person/api/list-people.service';
import { CreatePersonModal } from '@domain/person/components/CreatePersonModal';
import type { Person } from '@domain/person/person.type';
import dayjs from 'dayjs';

const COLUMNS: TableColumnsType<Person.Model> = [
    { title: 'Nome completo', dataIndex: 'name' },
    { title: 'CPF', dataIndex: 'cpf' },
    { title: 'E-mail', dataIndex: 'email' },
    {
        title: 'Data de nascimento',
        dataIndex: 'birth_date',
        render: (value: Person.Model['birth_date']) => dayjs(value).format('DD/MM/YYYY'),
    },
];

type ListState = 'loading' | 'ready' | 'error';

export function People() {
    const [people, setPeople] = useState<Person.Model[]>([]);
    const [listState, setListState] = useState<ListState>('loading');
    const [attempt, setAttempt] = useState(0);
    const [tableVersion, setTableVersion] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        let active = true;

        void listPeople().then(response => {
            if (!active)
                return;

            if (!response || typeof response !== 'object' || hasServiceError(response)
                || response.statusCode !== 200 || !Array.isArray(response.data?.people)) {
                setListState('error');
                return;
            }

            setPeople(response.data.people);
            setListState('ready');
        });

        return () => { active = false; };
    }, [attempt]);

    const retry = () => {
        setListState('loading');
        setAttempt(previous => previous + 1);
    };

    const handleCreated = (person: Person.Model) => {
        setPeople(current => [person, ...current.filter(item => item.id !== person.id)]);
        setTableVersion(version => version + 1);
    };

    return (
        <main>
            <Flex justify="space-between" align="center" wrap="wrap" gap="small">
                <Typography.Title level={3}>Pessoas</Typography.Title>
                <Button type="primary" onClick={() => setIsModalOpen(true)} disabled={listState === 'loading'}>
                    Cadastrar
                </Button>
            </Flex>

            {listState === 'error' && (
                <Alert
                    type="error"
                    showIcon
                    message="Não foi possível carregar a lista de pessoas."
                    action={<Button size="small" onClick={retry}>Tentar novamente</Button>}
                />
            )}

            {(listState !== 'error' || people.length > 0) && (
                <section aria-label="Lista de pessoas" aria-busy={listState === 'loading'}>
                    <Table key={tableVersion} columns={COLUMNS} dataSource={people} loading={listState === 'loading'} scroll={{ x: 'max-content' }} />
                </section>
            )}

            {isModalOpen && (
                <CreatePersonModal onClose={() => setIsModalOpen(false)} onCreated={handleCreated} />
            )}
        </main>
    );
}
