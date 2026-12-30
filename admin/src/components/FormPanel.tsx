import type { FormEvent, ReactNode } from 'react';
import { Icon } from './ui';

type Props = {
  title: string;
  description: string;
  closeLabel: string;
  submitLabel: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
};

export function FormPanel({ title, description, closeLabel, submitLabel, saving, error, onClose, onSubmit, children }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="form-panel" onSubmit={submit}>
      <div className="form-heading"><div><h3>{title}</h3><p>{description}</p></div><button type="button" className="icon-button" aria-label={closeLabel} onClick={onClose} disabled={saving}><Icon name="close" /></button></div>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="form-grid">{children}</div>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving...' : submitLabel}</button></div>
    </form>
  );
}
