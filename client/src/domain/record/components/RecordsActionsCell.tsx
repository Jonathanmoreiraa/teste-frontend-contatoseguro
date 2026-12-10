import { useState } from 'react';
import { Link } from 'react-router';

import { App, Button, Popconfirm, Space } from 'antd';

import { DeleteOutlined, EditOutlined, ProfileOutlined } from '@ant-design/icons';
import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { sleep } from '@domain/@shared/sleep';

import { deleteRecord } from '../api/delete-record.service';
import type { Record } from '../record.type';
import { useRecordsContext } from '../Records.context';

type Props = { record: Record.Model };

export function RecordsActionsCell({ record }: Props) {
    const [isPopconfirmVisible, setIsPopconfirmVisible] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const { setRecordId, setIsEditModalVisible, fetchRecords } = useRecordsContext();

    const app = App.useApp();

    const handleEdit = () => {
        setRecordId(record.id);
        setIsEditModalVisible(true);
    };

    const handleDelete = async () => {
        setIsSending(true);

        const response = await deleteRecord(record.id);

        await sleep(1000);

        setIsSending(false);

        if (hasServiceError(response))
            return handleServiceError(app, response);

        setIsPopconfirmVisible(false);
        fetchRecords();
    };

    return (
        <Space size="middle">
            <Link
                to={`/records/${record.id}`}
                title="Ver detalhes"
                aria-label={`Ver detalhes do relato #${record.id}`}
                style={{ color: 'rgba(0,0,0,0.88)' }}
            >
                <ProfileOutlined />
            </Link>

            <Button
                type="text"
                icon={<EditOutlined />}
                title="Editar"
                onClick={handleEdit}
            />

            <Popconfirm
                title="Excluir relato"
                description="Tem certeza que deseja excluir o relato?"
                open={isPopconfirmVisible}
                placement="left"
                cancelText="Não"
                okText="Sim"
                okType="danger"
                okButtonProps={{ loading: isSending }}
                onConfirm={handleDelete}
                onCancel={() => setIsPopconfirmVisible(false)}
            >
                <Button
                    type="text"
                    icon={<DeleteOutlined />}
                    title="Excluir"
                    onClick={() => setIsPopconfirmVisible(true)}
                />
            </Popconfirm>
        </Space>
    );
}
