import { useLayoutEffect, useRef, useState } from 'react';

import { Alert, App, DatePicker, Form, Input, Modal } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import type { Dayjs } from 'dayjs';

import { createPerson } from '../api/create-person.service';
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
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const sending = useRef(false);
    const mounted = useRef(false);

    useLayoutEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const close = () => {
        if (!sending.current)
            onClose();
    };

    const submit = async (values: Values) => {
        const cpf = normalizeCpf(values.cpf);
        if (!cpf || sending.current)
            return;

        sending.current = true;
        setIsSending(true);
        setError(null);

        try {
            const response = await createPerson({
                name: values.name.trim(),
                cpf,
                email: values.email.trim(),
                birth_date: values.birth_date.format('YYYY-MM-DD'),
            });

            if (!mounted.current)
                return;

            if (response && typeof response === 'object') {
                if (hasServiceError(response)) {
                    if (!(response instanceof Error) && response.statusCode === 409) {
                        form.setFields([{ name: 'cpf', errors: ['Este CPF já está cadastrado.'] }]);
                        return;
                    }
                } else {
                    const person = response.data?.person;
                    if (response.statusCode === 201 && person?.cpf === cpf
                        && Number.isSafeInteger(person.id)
                        && typeof person.name === 'string' && typeof person.email === 'string'
                        && typeof person.birth_date === 'string') {
                        onCreated(person);
                        message.success('Pessoa cadastrada com sucesso.');
                        onClose();
                        return;
                    }
                }
            }

            setError('Não foi possível confirmar o cadastro. Confira os dados e tente novamente.');
        } finally {
            sending.current = false;
            if (mounted.current)
                setIsSending(false);
        }
    };

    return (
        <Modal
            open
            title="Cadastrar pessoa"
            onOk={form.submit}
            okText="Cadastrar"
            confirmLoading={isSending}
            onCancel={close}
            cancelText="Cancelar"
            cancelButtonProps={{ disabled: isSending }}
            closable={!isSending}
            keyboard={!isSending}
            maskClosable={false}
        >
            {error && <Alert message={error} type="error" showIcon />}
            <Form form={form} layout="vertical" onFinish={submit} autoComplete="off" disabled={isSending}>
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
