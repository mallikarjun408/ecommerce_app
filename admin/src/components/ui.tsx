import type { ReactNode } from 'react';

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="4" rx="1.5" /><rect x="14" y="11" width="7" height="10" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    products: <><path d="M4 7 12 3l8 4-8 4-8-4Z" /><path d="M4 7v10l8 4 8-4V7M12 11v10" /></>,
    categories: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>,
    orders: <><path d="M5 4h14v16l-3-2-4 2-4-2-3 2V4Z" /><path d="M9 8h6M9 12h6" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function ListPagination({ page, pages, total, count, loading, onPage }: { page: number; pages: number; total: number; count: number; loading: boolean; onPage: (page: number) => void }) {
  return <div className="dashboard-pagination"><span>Showing {count} of {total} · Page {page} of {Math.max(pages, 1)}</span><div><button className="button button-secondary" type="button" disabled={loading || page <= 1} onClick={() => onPage(page - 1)}>Previous</button><button className="button button-secondary" type="button" disabled={loading || page >= pages} onClick={() => onPage(page + 1)}>Next</button></div></div>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div><span className="panel-tag">LIVE DATA</span></div>
      {children}
    </section>
  );
}

export function ListState({ loading, error, empty, icon, title, description, onRetry }: {
  loading: boolean; error: string | null; empty: boolean; icon: string; title: string; description: string; onRetry: () => void;
}) {
  if (loading) return <div className="state" role="status"><span className="spinner" /> Loading data...</div>;
  if (error) return <div className="state" role="alert"><div className="state-icon error-icon">!</div><h3>Couldn't load this list</h3><p>{error}</p><button className="button button-secondary" onClick={onRetry}>Try again</button></div>;
  if (empty) return <div className="state"><div className="state-icon"><Icon name={icon} size={25} /></div><h3>{title}</h3><p>{description}</p></div>;
  return null;
}

export function Status({ value }: { value?: string }) {
  const label = value || 'unknown';
  return <span className={`status status-${label.toLowerCase()}`}><span />{label.replace(/[-_]/g, ' ')}</span>;
}
