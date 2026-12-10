import { useRef, useState } from 'react';

import { Alert, App, DatePicker, Form, Input, Modal } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import type { Dayjs } from 'dayjs';

import { createPerson } from '../api/create-person.service';
import { listPeople } from '../api/list-people.service';
import { formatCpfInput, normalizeCpf } from '../cpf';
import type { Person } from '../person.type';

type Values = Omit<Person.CreateInput, 'birth_date'> & { birth_date: Dayjs };

type Props = {
    onClose: () => void;
    onCreated: (person: Person.Model) => void;
};

export function CreatePersonModal({ onClose, onCreated }: Props) {
    const [form] = Form.useForm<Values>();
    const { message } = App.useApp();
    const [isBusy, setIsBusy] = useState(false);
    const [uncertainSubmission, setUncertainSubmission] = useState<Person.CreateInput | null>(null);
    const [blockedCpf, setBlockedCpf] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{ type: 'warning' | 'error' | 'info'; text: string } | null>(null);
    const busy = useRef(false);

    const close = () => {
        if (!busy.current)
            onClose();
    };

    const complete = (person: Person.Model, text: string) => {
        onCreated(person);
        message.success(text);
        onClose();
    };

    const reconcile = async (input: Person.CreateInput) => {
        const response = await listPeople();

        if (!response || typeof response !== 'object' || hasServiceError(response) || !Array.isArray(response.data?.people)) {
            setFeedback({ type: 'warning', text: 'Não foi possível confirmar o cadastro. Consulte novamente antes de tentar cadastrar.' });
            return;
        }

        const existing = response.data.people.find(person => person.cpf === input.cpf);
        setUncertainSubmission(null);

        if (!existing) {
            setFeedback({ type: 'info', text: 'O CPF não foi encontrado na consulta. Confira os dados antes de tentar cadastrar novamente.' });
            return;
        }

        if (existing.name === input.name && existing.email === input.email && existing.birth_date === input.birth_date) {
            complete(existing, 'Cadastro localizado.');
            return;
        }

        setBlockedCpf(input.cpf);
        form.setFields([{ name: 'cpf', errors: ['Este CPF já está cadastrado com dados diferentes.'] }]);
        setFeedback({ type: 'warning', text: 'Os dados do cadastro existente diferem dos dados enviados. Confira as informações na listagem de Pessoas.' });
    };

    const run = async (operation: () => Promise<void>) => {
        if (busy.current)
            return;

        busy.current = true;
        setIsBusy(true);
        setFeedback(null);

        try {
            await operation();
        } finally {
            busy.current = false;
            setIsBusy(false);
        }
    };

    const submit = (values: Values) => {
        const cpf = normalizeCpf(values.cpf);
        if (!cpf || uncertainSubmission)
            return;

        if (cpf === blockedCpf) {
            form.setFields([{ name: 'cpf', errors: ['Este CPF já está cadastrado.'] }]);
            return;
        }

        const input = {
            name: values.name.trim(),
            cpf,
            email: values.email.trim(),
            birth_date: values.birth_date.format('YYYY-MM-DD'),
        };

        return run(async () => {
            const response = await createPerson(input);
            const hasEnvelope = response && typeof response === 'object';

            if (hasEnvelope && hasServiceError(response) && !(response instanceof Error) && response.statusCode >= 400 && response.statusCode < 500) {
                if (response.statusCode === 409) {
                    setBlockedCpf(cpf);
                    form.setFields([{ name: 'cpf', errors: ['Este CPF já está cadastrado.'] }]);
                } else {
                    setFeedback({ type: 'error', text: 'O cadastro não foi aceito. Confira os dados e tente novamente.' });
                }
                return;
            }

            if (hasEnvelope && !hasServiceError(response) && response.data?.person) {
                complete(response.data.person, 'Pessoa cadastrada com sucesso.');
                return;
            }

            setUncertainSubmission(input);
            await reconcile(input);
        });
    };

    return (
        <Modal
            open
            title="Cadastrar pessoa"
            onOk={() => uncertainSubmission ? void run(() => reconcile(uncertainSubmission)) : form.submit()}
            okText={uncertainSubmission ? 'Consultar novamente' : 'Cadastrar'}
            confirmLoading={isBusy}
            onCancel={close}
            cancelText="Cancelar"
            cancelButtonProps={{ disabled: isBusy }}
            closable={!isBusy}
            keyboard={!isBusy}
            maskClosable={false}
        >
            {feedback && <Alert message={feedback.text} type={feedback.type} showIcon />}
            <Form form={form} layout="vertical" onFinish={submit} autoComplete="off" disabled={isBusy || Boolean(uncertainSubmission)}>
                <Form.Item name="name" label="Nome completo" rules={[{ required: true, whitespace: true, message: 'Informe o nome completo.' }]}>
                    <Input />
                </Form.Item>
                <Form.Item name="cpf" label="CPF" normalize={formatCpfInput} rules={[
                    { required: true, message: 'Informe o CPF.' },
                    {
                        validator: (_, value: string | undefined) => !value || normalizeCpf(value)
                            ? Promise.resolve()
                            : Promise.reject(new Error('Informe 11 dígitos ou use o formato 000.000.000-00.')),
                    },
                ]}>
                    <Input inputMode="numeric" placeholder="000.000.000-00" />
                </Form.Item>
                <Form.Item name="email" label="E-mail" rules={[
                    { required: true, message: 'Informe o e-mail.' },
                    { type: 'email', transform: (value: string | undefined) => value?.trim(), message: 'Informe um e-mail válido.' },
                ]}>
                    <Input type="email" />
                </Form.Item>
                <Form.Item name="birth_date" label="Data de nascimento" rules={[
                    { required: true, message: 'Informe a data de nascimento.' },
                    {
                        validator: (_, value: Dayjs | undefined) => !value || value.isValid()
                            ? Promise.resolve()
                            : Promise.reject(new Error('Informe uma data de nascimento válida.')),
                    },
                ]}>
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                </Form.Item>
            </Form>
        </Modal>
    );
}
