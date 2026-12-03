import { useMemo, useState } from 'react';
import { Bell, CalendarDays, CheckCircle, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

const filters = [
  ['ALL', 'All'],
  ['UNREAD', 'Unread'],
  ['APPLICATION', 'Applications'],
  ['INTERVIEW', 'Interviews'],
];

function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
}

function NotificationIcon({ type }) {
  const Icon =
    type === 'APPLICATION'
      ? ClipboardList
      : type === 'INTERVIEW'
        ? CalendarDays
        : Bell;
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EBF3F9] text-primary">
      <Icon aria-hidden="true" size={18} />
    </span>
  );
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState('ALL');
  const visibleNotifications = useMemo(() => {
    const filtered = notifications.filter((notification) => {
      if (filter === 'UNREAD') return !notification.isRead;
      return filter === 'ALL' || notification.type === filter;
    });
    return filtered.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [filter, notifications]);

  function openNotification(notification) {
    markAsRead(notification.id);
    if (notification.link) navigate(notification.link);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-semibold text-ink">Notifications</h1>
        <Button
          className="self-start sm:self-auto"
          disabled={!notifications.some((notification) => !notification.isRead)}
          onClick={markAllAsRead}
          type="button"
        >
          Mark all as read
        </Button>
      </header>

      <div aria-label="Filter notifications" className="flex flex-wrap gap-2">
        {filters.map(([value, label]) => (
          <button
            aria-pressed={filter === value}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              filter === value
                ? 'border-primary bg-primary text-white'
                : 'border-[#E2E8F0] bg-white text-muted hover:border-primary hover:text-primary'
            }`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      {visibleNotifications.length ? (
        <Card className="!border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden">
          {visibleNotifications.map((notification) => (
            <button
              className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-[#EBF3F9]/60 sm:px-5 ${
                notification.isRead ? 'bg-white' : 'bg-[#EBF3F9]/50'
              }`}
              key={notification.id}
              onClick={() => openNotification(notification)}
              type="button"
            >
              <NotificationIcon type={notification.type} />
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-ink">
                    {notification.title}
                  </span>
                  {!notification.isRead && (
                    <span
                      aria-label="Unread"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"
                    />
                  )}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {notification.message}
                </span>
                <span className="mt-2 block text-xs text-muted">
                  {formatTimestamp(notification.createdAt)}
                </span>
              </span>
            </button>
          ))}
        </Card>
      ) : (
        <Card className="!border-[#E2E8F0] flex flex-col items-center px-5 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF3F9] text-primary">
            {filter === 'INTERVIEW' ? (
              <CalendarDays aria-hidden="true" size={24} />
            ) : filter === 'APPLICATION' ? (
              <ClipboardList aria-hidden="true" size={24} />
            ) : (
              <CheckCircle aria-hidden="true" size={24} />
            )}
          </span>
          <p className="mt-4 font-semibold text-ink">No notifications yet</p>
        </Card>
      )}
    </div>
  );
}
