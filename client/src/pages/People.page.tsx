import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Alert, Button, Empty, Flex, Input, type InputRef, type TableColumnsType, Typography } from 'antd';

import { EditOutlined } from '@ant-design/icons';
import { hasServiceError } from '@domain/@shared/service.helper';
import { Table } from '@domain/@shared/Table';
import { listPeople } from '@domain/person/api/list-people.service';
import { CreatePersonModal } from '@domain/person/components/CreatePersonModal';
import { PersonModal } from '@domain/person/components/PersonModal';
import { filterPeople } from '@domain/person/people-search';
import { isPeopleList, type Person } from '@domain/person/person.type';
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
    const [search, setSearch] = useState('');
    const [listState, setListState] = useState<ListState>('loading');
    const [attempt, setAttempt] = useState(0);
    const [tableVersion, setTableVersion] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [personToEdit, setPersonToEdit] = useState<Person.Model | null>(null);
    const editTrigger = useRef<HTMLElement>(null);
    const searchInput = useRef<InputRef>(null);

    useLayoutEffect(() => {
        const trigger = editTrigger.current;
        if (personToEdit || !trigger)
            return;

        editTrigger.current = null;
        if (trigger.isConnected && !trigger.matches(':disabled'))
            trigger.focus();
        else
            searchInput.current?.focus();
    }, [personToEdit]);

    useEffect(() => {
        let active = true;

        void listPeople().then(response => {
            if (!active)
                return;

            if (!response || typeof response !== 'object' || hasServiceError(response)
                || response.statusCode !== 200 || !isPeopleList(response.data?.people)) {
                setListState('error');
                return;
            }

            setPeople(response.data.people);
            setListState('ready');
        }).catch(() => {
            if (active)
                setListState('error');
        });

        return () => { active = false; };
    }, [attempt]);

    const retry = () => {
        setListState('loading');
        setAttempt(previous => previous + 1);
    };

    const handleCreated = (person: Person.Model) => {
        setPeople(current => [person, ...current.filter(item => item.id !== person.id)]);
        setSearch('');
        setTableVersion(version => version + 1);
    };

    const handleUpdated = (person: Person.Model) => {
        setPeople(current => current.map(item => item.id === person.id ? person : item));
    };

    const columns: TableColumnsType<Person.Model> = [
        ...COLUMNS,
        {
            key: 'actions',
            render: (_, person) => (
                <Button
                    type="text"
                    icon={<EditOutlined />}
                    title="Editar"
                    aria-label={`Editar ${person.name}`}
                    disabled={listState === 'loading'}
                    onClick={event => {
                        editTrigger.current = event.currentTarget;
                        setPersonToEdit(person);
                    }}
                />
            ),
        },
    ];
    const filteredPeople = filterPeople(people, search);
    const emptyText = (
        <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={people.length === 0 ? 'Nenhuma pessoa cadastrada.' : 'Nenhuma pessoa encontrada.'}
        />
    );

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
                    <Input
                        ref={searchInput}
                        aria-label="Buscar por nome ou início do CPF"
                        placeholder="Buscar por nome ou início do CPF"
                        allowClear
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        disabled={listState === 'loading'}
                        style={{ maxWidth: 360, marginBottom: 16 }}
                    />
                    <Table
                        key={tableVersion}
                        columns={columns}
                        dataSource={filteredPeople}
                        loading={listState === 'loading'}
                        scroll={{ x: 'max-content' }}
                        locale={{ emptyText }}
                    />
                </section>
            )}

            {isModalOpen && (
                <CreatePersonModal onClose={() => setIsModalOpen(false)} onCreated={handleCreated} />
            )}
            {personToEdit && (
                <PersonModal person={personToEdit} onClose={() => setPersonToEdit(null)} onSaved={handleUpdated} />
            )}
        </main>
    );
}
