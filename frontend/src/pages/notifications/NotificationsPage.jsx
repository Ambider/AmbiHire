import { useMemo, useState } from 'react';
import { Bell, BellOff, CalendarDays, CheckCheck, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import CardHeader from '../../components/ui/CardHeader.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FilterPills from '../../components/ui/FilterPills.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

const filters = [
  ['ALL', 'All'],
  ['UNREAD', 'Unread'],
  ['APPLICATION', 'Applications'],
  ['INTERVIEW', 'Interviews'],
];

const typeStyles = {
  APPLICATION: { icon: ClipboardList, chip: 'bg-brand-tint text-brand' },
  INTERVIEW: { icon: CalendarDays, chip: 'bg-status-warning-bg text-status-warning-text' },
  DEFAULT: { icon: Bell, chip: 'bg-surface-secondary text-muted' },
};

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

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState('ALL');
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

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
    <div className="space-y-5">
      <PageHeader
        description="Application updates and interview notices from your hiring teams."
        eyebrow="Inbox"
        title="Notifications"
      >
        <Button
          disabled={!unreadCount}
          onClick={markAllAsRead}
          type="button"
          variant="secondary"
        >
          <CheckCheck aria-hidden="true" size={16} />
          Mark all as read
        </Button>
      </PageHeader>

      <FilterPills
        counts={{ ALL: notifications.length, UNREAD: unreadCount }}
        label="Filter notifications"
        onChange={setFilter}
        options={filters}
        value={filter}
      />

      {visibleNotifications.length ? (
        <Card className="overflow-hidden">
          <CardHeader
            description={`${unreadCount} unread of ${notifications.length} notifications`}
            icon={Bell}
            title="Activity"
          />
          <ul className="divide-y divide-border">
            {visibleNotifications.map((notification) => {
              const style = typeStyles[notification.type] || typeStyles.DEFAULT;
              const Icon = style.icon;
              return (
                <li key={notification.id}>
                  <button
                    className={`flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-secondary/50 ${
                      notification.isRead ? '' : 'bg-brand-tint/60'
                    }`}
                    onClick={() => openNotification(notification)}
                    type="button"
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.chip}`}
                    >
                      <Icon aria-hidden="true" size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-3">
                        <span className="text-[13.5px] font-semibold text-ink">
                          {notification.title}
                        </span>
                        {!notification.isRead && (
                          <span
                            aria-label="Unread"
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                          />
                        )}
                      </span>
                      <span className="mt-1 block text-[12.5px] leading-5 text-muted">
                        {notification.message}
                      </span>
                      <span className="mt-1.5 block text-[11px] text-faint">
                        {formatTimestamp(notification.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ) : (
        <Card>
          <EmptyState
            description="Updates about your applications and interviews will land here."
            icon={BellOff}
            title="Nothing here yet"
          />
        </Card>
      )}
    </div>
  );
}
