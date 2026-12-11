import type { Person } from '../person.type';
import { PersonModal } from './PersonModal';

type Props = {
    onClose: () => void;
    onCreated: (person: Person.Model) => void;
};

export function CreatePersonModal({ onClose, onCreated }: Props) {
    return <PersonModal onClose={onClose} onSaved={onCreated} />;
}
