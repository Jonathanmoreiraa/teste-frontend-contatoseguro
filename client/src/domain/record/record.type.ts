export namespace Record {
    export type Status =
        | 'awaiting_investigation'
        | 'investigation_in_progress'
        | 'resolved'
        | 'archived';

    export type Model = {
        id: number;
        title: string;
        description: string;
        status: Status;
        company_id: number;
        created_at: string;
        updated_at: string;
        deleted_at: string | null;
    };
}

export const RECORD_STATUS_LABELS: Record<Record.Status, string> = {
    awaiting_investigation: 'Aguardando investigação',
    investigation_in_progress: 'Investigação em andamento',
    resolved: 'Resolvido',
    archived: 'Arquivado',
};
