import { useState, type FormEvent } from 'react';
import type { SalesPeriod } from '../../hooks/useDashboard';

export function SalesPeriodFilter({ onApply }: { onApply: (period: SalesPeriod) => void }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  function applyRange(event: FormEvent) {
    event.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setDateError('Start date must not be after end date.');
      return;
    }
    setDateError(null);
    onApply({ start: startDate, end: endDate });
  }

  function showAllTime() {
    setStartDate('');
    setEndDate('');
    setDateError(null);
    onApply({ start: '', end: '' });
  }

  return (
    <>
      <form className="dashboard-filters" onSubmit={applyRange}>
        <div><strong>Sales period</strong><small>Based on order date, inclusive (UTC)</small></div>
        <label>From<input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} /></label>
        <label>To<input type="date" value={endDate} onChange={event => setEndDate(event.target.value)} /></label>
        <button className="button button-primary" type="submit">Apply</button>
        <button className="button button-secondary" type="button" onClick={showAllTime}>All time</button>
      </form>
      {dateError && <div className="alert" role="alert">{dateError}</div>}
    </>
  );
}
