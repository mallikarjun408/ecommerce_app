import adminApi from '../api';
import { ListState, PageHeading, Panel, Status } from '../components/ui';
import { useList } from '../hooks/useList';
import type { Customer } from '../types';

const loadUsers = () => adminApi.getUsers({ page: 1, limit: 20 });

export function UsersPage() {
  const { items, loading, error, reload } = useList<Customer>(loadUsers);
  return (
    <>
      <PageHeading eyebrow="AUDIENCE" title="Customers" description="Get to know the people behind your orders." />
      <Panel title="Customer accounts" description="View the latest customer and admin accounts.">
        <ListState loading={loading} error={error} empty={!items.length} icon="users" title="No accounts yet" description="Customer accounts will appear here when available." onRetry={reload} />
        {!loading && !error && items.length > 0 && <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{items.map(user => <tr key={user._id}><td><strong>{user.firstName} {user.lastName}</strong></td><td>{user.email}</td><td className="capitalize">{user.role}</td><td><Status value={user.status} /></td></tr>)}</tbody></table></div>}
        {!loading && !error && <div className="panel-footer">Showing {items.length} of up to 20 accounts</div>}
      </Panel>
      <p className="page-note">Account creation is not available in this panel yet.</p>
    </>
  );
}
