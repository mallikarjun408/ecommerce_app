type Props<T extends string> = {
  label: string;
  value: T;
  options: readonly T[];
  disabled: boolean;
  onChange: (value: T) => void;
};

export function StatusSelect<T extends string>({ label, value, options, disabled, onChange }: Props<T>) {
  return (
    <select className="status-select" aria-label={label} value={value} disabled={disabled} onChange={event => onChange(event.target.value as T)}>
      {options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}
