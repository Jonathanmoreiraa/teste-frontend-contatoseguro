import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Alert, Button, Col, Form, Row, Select, Typography } from 'antd';

import { PlusOutlined, UserAddOutlined } from '@ant-design/icons';
import { hasServiceError } from '@domain/@shared/service.helper';
import { listPeople } from '@domain/person/api/list-people.service';
import { CreatePersonModal } from '@domain/person/components/CreatePersonModal';
import { maskCpfForDisplay } from '@domain/person/cpf';
import { filterPeople } from '@domain/person/people-search';
import type { Person } from '@domain/person/person.type';

import { createInvolvement } from '../api/create-involvement.service';
import { type Involvement, INVOLVEMENT_LABELS, isInvolvementType } from '../involvement.type';

type Props = {
    recordId: number;
    involvements: Involvement.Model[] | undefined;
    onAttempt: () => void;
    onSaved: () => void;
    onConflict: () => void;
    onRecordUnavailable: () => void;
    onRefreshInvolvements: () => void;
};

type PeopleState = {
    status: 'loading' | 'error' | 'ready';
    items: Person.Model[];
    selectedId?: number;
};

const ROLE_OPTIONS = Object.entries(INVOLVEMENT_LABELS).map(([value, label]) => ({ value, label }));
const SAVE_ERROR = 'Não foi possível confirmar o vínculo. Confira os dados e tente novamente.';

export function InvolvementForm({ recordId, involvements, onAttempt, onSaved, onConflict, onRecordUnavailable, onRefreshInvolvements }: Props) {
    const [people, setPeople] = useState<PeopleState>({ status: 'loading', items: [] });
    const [search, setSearch] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [role, setRole] = useState<Involvement.Type>();
    const [error, setError] = useState<{ message: string; field?: 'person' } | null>(null);
    const [isSending, setIsSending] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const createPersonButton = useRef<HTMLButtonElement>(null);
    const sending = useRef(false);
    const mounted = useRef(false);

    useLayoutEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        let active = true;

        async function loadPeople() {
            try {
                const response = await listPeople();
                if (!active)
                    return;

                if (!response || typeof response !== 'object' || hasServiceError(response)
                    || response.statusCode !== 200 || !Array.isArray(response.data?.people)
                    || !response.data.people.every(person => person && Number.isSafeInteger(person.id)
                        && typeof person.name === 'string' && typeof person.cpf === 'string')) {
                    setPeople(current => ({ ...current, status: 'error' }));
                    return;
                }

                const items = response.data.people;
                const receivedIds = new Set(items.map(person => person.id));
                setPeople(current => {
                    // During a read, local items are people already confirmed by the create request.
                    const available = [...current.items.filter(person => !receivedIds.has(person.id)), ...items];
                    return {
                        status: 'ready',
                        items: available,
                        selectedId: available.some(person => person.id === current.selectedId) ? current.selectedId : undefined,
                    };
                });
            } catch {
                if (active)
                    setPeople(current => ({ ...current, status: 'error' }));
            }
        }

        void loadPeople();
        return () => { active = false; };
    }, [attempt]);

    const refreshPeople = () => {
        setPeople(current => ({
            ...current,
            status: 'loading',
            items: current.status === 'ready' ? [] : current.items,
        }));
        setAttempt(value => value + 1);
    };

    const selectPerson = (selectedId: number | undefined) => {
        setPeople(current => ({ ...current, selectedId }));
    };

    const closeCreateModal = () => {
        setIsCreateModalOpen(false);
        createPersonButton.current?.focus();
    };

    const handleCreated = (person: Person.Model) => {
        setPeople(current => ({
            ...current,
            items: [person, ...current.items.filter(item => item.id !== person.id)],
            selectedId: person.id,
        }));
        setSearch('');
        setError(null);
    };

    const rolesByPerson = new Map(involvements?.map(item => [item.person_id, item.type]));
    const { items, selectedId } = people;
    const matchingIds = new Set(filterPeople(items, search).map(person => person.id));
    const options = items.map(({ id, name, cpf }) => {
        const maskedCpf = maskCpfForDisplay(cpf);
        const currentRole = rolesByPerson.get(id);
        const roleText = currentRole ? `Já vinculada como ${INVOLVEMENT_LABELS[currentRole]}` : null;
        return {
            value: id,
            label: name + (maskedCpf ? ` (${maskedCpf})` : '') + (roleText ? ` - ${roleText}` : ''),
            name,
            maskedCpf,
            roleText,
            disabled: currentRole !== undefined,
        };
    });
    const selectedOption = options.find(option => option.value === selectedId);
    const canSubmit = people.status === 'ready' && involvements !== undefined && selectedOption !== undefined
        && !rolesByPerson.has(selectedOption.value) && isInvolvementType(role);

    const submit = async () => {
        if (sending.current || isCreateModalOpen || !canSubmit || !selectedOption || !role)
            return;

        const input = { person_id: selectedOption.value, type: role };
        sending.current = true;
        setIsSending(true);
        setError(null);
        onAttempt();

        try {
            const response = await createInvolvement(recordId, input);
            if (!mounted.current)
                return;

            if (response && typeof response === 'object') {
                if (hasServiceError(response)) {
                    if (!(response instanceof Error) && response.statusCode === 409) {
                        onConflict();
                        return;
                    }

                    if (!(response instanceof Error) && response.statusCode === 404) {
                        const description = response.error?.description;
                        if (description === 'Record not found') {
                            onRecordUnavailable();
                        } else if (description === 'Person not found') {
                            selectPerson(undefined);
                            setError({
                                field: 'person',
                                message: 'A pessoa selecionada não está mais disponível. Selecione outra pessoa para continuar.',
                            });
                            refreshPeople();
                        } else {
                            setError({ message: 'Não foi possível localizar o relato ou a pessoa. Confira os dados atualizados.' });
                            refreshPeople();
                            onRefreshInvolvements();
                        }
                        return;
                    }
                } else {
                    const saved = response.data?.involvement;
                    if (response.statusCode === 201 && saved?.record_id === recordId
                        && saved.person_id === input.person_id && saved.type === input.type) {
                        selectPerson(undefined);
                        setRole(undefined);
                        onSaved();
                        return;
                    }
                }
            }

            setError({ message: SAVE_ERROR });
        } catch {
            if (mounted.current)
                setError({ message: SAVE_ERROR });
        } finally {
            sending.current = false;
            if (mounted.current)
                setIsSending(false);
        }
    };

    const personError = error?.field === 'person' ? error.message : undefined;

    const form = (
        <Form layout="vertical" onFinish={submit} disabled={isSending} aria-label="Vincular pessoa ao relato">
            {error && !error.field && <Alert type="error" showIcon message={error.message} style={{ marginBottom: 16 }} />}
            {people.status === 'error' && (
                <Alert type="error" showIcon message="Não foi possível carregar as pessoas."
                    action={<Button onClick={refreshPeople}>Tentar novamente</Button>} style={{ marginBottom: 16 }} />
            )}
            <Row gutter={[16, 0]}>
                <Col xs={24} sm={12}>
                    <Form.Item
                        label="Pessoa"
                        htmlFor="involvement-person"
                        required
                        validateStatus={personError ? 'error' : undefined}
                        extra={(
                            <>
                                <div>Busque por nome ou pelo início do CPF.</div>
                                <Button
                                    ref={createPersonButton}
                                    htmlType="button"
                                    size="small"
                                    icon={<UserAddOutlined />}
                                    disabled={isSending || people.status === 'loading'}
                                    onClick={() => setIsCreateModalOpen(true)}
                                    style={{ marginTop: 8 }}
                                >
                                    Cadastrar pessoa
                                </Button>
                            </>
                        )}
                        help={personError && <span id="involvement-person-error" role="alert">{personError}</span>}
                    >
                        <Select<number | undefined, (typeof options)[number]>
                            id="involvement-person"
                            aria-required="true"
                            aria-invalid={personError ? true : undefined}
                            aria-describedby={personError ? 'involvement-person-error' : undefined}
                            allowClear
                            showSearch
                            searchValue={search}
                            onSearch={setSearch}
                            onDropdownVisibleChange={open => {
                                if (!open)
                                    setSearch('');
                            }}
                            filterOption={(_, option) => option !== undefined && matchingIds.has(option.value)}
                            value={selectedId}
                            onChange={value => {
                                selectPerson(value);
                                if (personError && value !== undefined)
                                    setError(null);
                            }}
                            options={options}
                            optionRender={({ data }) => (
                                <>
                                    {data.name}
                                    {data.maskedCpf && <Typography.Text type="secondary"> ({data.maskedCpf})</Typography.Text>}
                                    {data.roleText && ` - ${data.roleText}`}
                                </>
                            )}
                            popupClassName="involvement-person-options"
                            loading={people.status === 'loading'}
                            disabled={isSending || people.status !== 'ready'}
                            placeholder="Selecione uma pessoa"
                            notFoundContent={items.length === 0 ? 'Nenhuma pessoa cadastrada.' : 'Nenhuma pessoa encontrada.'}
                        />
                    </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                    <Form.Item label="Tipo de envolvimento" htmlFor="involvement-role" required>
                        <Select<Involvement.Type | undefined>
                            id="involvement-role"
                            aria-required="true"
                            allowClear
                            value={role}
                            onChange={setRole}
                            options={ROLE_OPTIONS}
                            placeholder="Selecione um papel"
                        />
                    </Form.Item>
                </Col>
            </Row>
            <Form.Item style={{ marginBottom: 0, textAlign: 'end' }}>
                <Button htmlType="submit" type="primary" icon={<PlusOutlined />} loading={isSending} disabled={!canSubmit || isSending}>
                    Vincular pessoa
                </Button>
            </Form.Item>
        </Form>
    );

    return (
        <>
            {form}
            {isCreateModalOpen && <CreatePersonModal onClose={closeCreateModal} onCreated={handleCreated} />}
        </>
    );
}
