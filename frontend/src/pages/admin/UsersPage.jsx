import { useEffect, useMemo, useState } from 'react';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import Input from '../../components/ui/Input.jsx';
import {
  getAdminUsers,
  setAdminUserActive,
} from '../../services/admin.js';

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
        if (active) setLoading(false);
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
    <div>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">User Management</h1>
        <p className="mt-1 text-sm text-muted">
          Review and manage candidate and recruiter accounts.
        </p>
      </header>

      <Card className="mb-5 p-4">
        <Input
          aria-label="Search users"
          id="user-search"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email"
          value={search}
        />
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter by role">
          {roleFilters.map(([value, label]) => (
            <button
              aria-pressed={role === value}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                role === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-muted hover:border-primary hover:text-primary'
              }`}
              key={value}
              onClick={() => setRole(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {error && (
        <Card className="mb-4 p-4 text-sm text-[#9E2105]" role="alert">
          {error}
        </Card>
      )}
      {loading ? (
        <Card className="p-5 text-sm text-muted">Loading users...</Card>
      ) : filteredUsers.length === 0 ? (
        <Card className="p-6 text-sm text-muted">No users found.</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-white text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Joined Date</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4 font-medium text-ink">
                      {user.fullName}
                    </td>
                    <td className="px-5 py-4 text-muted">{user.email}</td>
                    <td className="px-5 py-4">
                      <Badge>{user.role}</Badge>
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        className={
                          user.isActive
                            ? ''
                            : 'bg-[#F4F1EE] text-muted'
                        }
                      >
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        className="whitespace-nowrap font-medium text-primary hover:text-primary-hover disabled:text-[#91867F] disabled:opacity-100"
                        disabled={updatingId === user.id}
                        onClick={() => toggleActive(user)}
                        type="button"
                      >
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
