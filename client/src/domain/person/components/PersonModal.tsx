import { useLayoutEffect, useRef, useState } from 'react';

import { Alert, App, DatePicker, Divider, Form, Input, Modal } from 'antd';

import { hasServiceError } from '@domain/@shared/service.helper';
import dayjs, { type Dayjs } from 'dayjs';

import { createPerson } from '../api/create-person.service';
import { updatePerson } from '../api/update-person.service';
import { formatCpfInput, normalizeCpf } from '../cpf';
import type { Person } from '../person.type';

type Values = Omit<Person.CreateInput, 'birth_date'> & { birth_date: Dayjs };

type Props = {
    person?: Person.Model;
    onClose: () => void;
    onSaved: (person: Person.Model) => void;
};

export function PersonModal({ person, onClose, onSaved }: Props) {
    const [form] = Form.useForm<Values>();
    const { message } = App.useApp();
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const sending = useRef(false);
    const mounted = useRef(false);
    const initialValues: Values | undefined = person && {
        name: person.name,
        cpf: formatCpfInput(person.cpf),
        email: person.email,
        birth_date: dayjs(person.birth_date),
    };
    const saveError = person
        ? 'Não foi possível confirmar a edição. Confira os dados e tente novamente.'
        : 'Não foi possível confirmar o cadastro. Confira os dados e tente novamente.';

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
            const input: Person.CreateInput = {
                name: values.name.trim(),
                cpf,
                email: values.email.trim(),
                birth_date: values.birth_date.format('YYYY-MM-DD'),
            };
            const response = person ? await updatePerson(person.id, input) : await createPerson(input);

            if (!mounted.current)
                return;

            if (response && typeof response === 'object') {
                if (hasServiceError(response)) {
                    if (!(response instanceof Error) && response.statusCode === 409) {
                        form.setFields([{ name: 'cpf', errors: ['Este CPF já está cadastrado.'] }]);
                        return;
                    }
                } else {
                    const saved = response.data?.person;
                    if (response.statusCode === (person ? 200 : 201) && saved?.cpf === cpf
                        && Number.isSafeInteger(saved.id) && (!person || saved.id === person.id)
                        && typeof saved.name === 'string' && typeof saved.email === 'string'
                        && typeof saved.birth_date === 'string') {
                        onSaved(saved);
                        message.success(person ? 'Pessoa atualizada com sucesso.' : 'Pessoa cadastrada com sucesso.');
                        onClose();
                        return;
                    }
                }
            }

            setError(saveError);
        } catch {
            if (mounted.current)
                setError(saveError);
        } finally {
            sending.current = false;
            if (mounted.current)
                setIsSending(false);
        }
    };

    return (
        <Modal
            open
            title={person ? 'Editar pessoa' : 'Cadastrar pessoa'}
            onOk={form.submit}
            okText={person ? 'Confirmar' : 'Cadastrar'}
            confirmLoading={isSending}
            onCancel={close}
            cancelText="Cancelar"
            cancelButtonProps={{ disabled: isSending }}
            closable={!isSending}
            keyboard={!isSending}
            maskClosable={false}
        >
            {person && <Divider />}
            {error && <Alert message={error} type="error" showIcon />}
            <Form form={form} layout="vertical" onFinish={submit} initialValues={initialValues} autoComplete="off" disabled={isSending}>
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
