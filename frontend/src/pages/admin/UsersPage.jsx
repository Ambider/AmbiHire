import { useEffect, useMemo, useState } from 'react';
import { Search, ShieldCheck, UserX, Users } from 'lucide-react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FilterPills from '../../components/ui/FilterPills.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { getAdminUsers, setAdminUserActive } from '../../services/admin.js';

const roleFilters = [
  ['ALL', 'All'],
  ['CANDIDATE', 'Candidates'],
  ['RECRUITER', 'Recruiters'],
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
}

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?'
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminUsers(role)
      .then((result) => {
        if (active) setUsers(result);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Unable to load users.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [role]);

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter(
      (user) =>
        !term ||
        `${user.fullName} ${user.email}`.toLowerCase().includes(term),
    );
  }, [users, search]);

  async function toggleActive(user) {
    const isActive = !user.isActive;
    setUpdatingId(user.id);
    setError('');
    try {
      await setAdminUserActive(user.id, isActive);
      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? { ...item, isActive } : item,
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message);
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        description="Every candidate and recruiter account, with the ability to deactivate access."
        eyebrow="Admin console"
        title="User management"
      />

      <Card className="p-4">
        <div className="relative">
          <span className="sr-only">Search users</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
            size={16}
          />
          <input
            aria-label="Search users"
            className="field pl-9"
            id="user-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email"
            value={search}
          />
        </div>
        <div className="mt-3">
          <FilterPills
            label="Filter by role"
            onChange={setRole}
            options={roleFilters}
            value={role}
          />
        </div>
      </Card>

      {error && (
        <Card className="p-4 text-body text-status-danger-text" role="alert">
          {error}
        </Card>
      )}

      {loading ? (
        <Card className="p-5 text-body text-muted">Loading users...</Card>
      ) : filteredUsers.length === 0 ? (
        <Card>
          <EmptyState
            description="Try a different name, email or role filter."
            icon={Users}
            title="No users found"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader
            description={`${filteredUsers.length} ${filteredUsers.length === 1 ? 'account' : 'accounts'} shown`}
            icon={ShieldCheck}
            title="Accounts"
          />
          <div className="overflow-x-auto">
            <table className="tbl min-w-[600px]">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th className="hidden sm:table-cell">Joined</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-secondary text-[10.5px] font-semibold text-muted">
                          {getInitials(user.fullName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{user.fullName}</p>
                          <p className="mt-0.5 truncate text-[11.5px] text-faint">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge>{user.role}</Badge>
                    </td>
                    <td className="hidden whitespace-nowrap text-muted sm:table-cell">
                      {formatDate(user.createdAt)}
                    </td>
                    <td>
                      <Badge dot>{user.isActive ? 'ACTIVE' : 'INACTIVE'}</Badge>
                    </td>
                    <td className="text-right">
                      <button
                        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-[12px] font-medium transition-colors disabled:opacity-50 ${
                          user.isActive
                            ? 'border-border text-muted hover:border-status-danger-bg hover:bg-status-danger-bg hover:text-status-danger-text'
                            : 'border-border text-brand hover:border-brand/30 hover:bg-brand-tint'
                        }`}
                        disabled={updatingId === user.id}
                        onClick={() => toggleActive(user)}
                        type="button"
                      >
                        {user.isActive && <UserX aria-hidden="true" size={13} />}
                        {updatingId === user.id
                          ? 'Saving...'
                          : user.isActive
                            ? 'Deactivate'
                            : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
