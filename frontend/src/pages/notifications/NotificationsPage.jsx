import { useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  CheckCircle,
  ClipboardList,
  Inbox,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';

const filters = [
  { value: 'ALL', label: 'All', icon: Inbox },
  { value: 'UNREAD', label: 'Unread', icon: Bell },
  { value: 'APPLICATION', label: 'Applications', icon: ClipboardList },
  { value: 'INTERVIEW', label: 'Interviews', icon: CalendarDays },
];

const emptyStates = {
  ALL: {
    title: 'You’re all caught up',
    description: 'New updates will appear here when they are available.',
    icon: Inbox,
  },
  UNREAD: {
    title: 'No unread notifications',
    description: 'You’ve read everything in your notification center.',
    icon: CheckCircle,
  },
  APPLICATION: {
    title: 'No application updates yet',
    description: 'Updates about your applications will appear here.',
    icon: ClipboardList,
  },
  INTERVIEW: {
    title: 'No interview updates yet',
    description: 'Interview-related updates will appear here.',
    icon: CalendarDays,
  },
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

function NotificationIcon({ type }) {
  const Icon =
    type === 'APPLICATION'
      ? ClipboardList
      : type === 'INTERVIEW'
        ? CalendarDays
        : Bell;
  const color =
    type === 'APPLICATION'
      ? 'bg-[#FDF1E8] text-[#CC4E0B]'
      : type === 'INTERVIEW'
        ? 'bg-[#FDF1E8] text-[#CC4E0B]'
        : 'bg-[#FDF1E8] text-[#CC4E0B]';

  return (
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
      <Icon aria-hidden="true" size={19} />
    </span>
  );
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();
  const [filter, setFilter] = useState('ALL');
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  const filterCounts = useMemo(
    () => ({
      ALL: notifications.length,
      UNREAD: unreadCount,
      APPLICATION: notifications.filter(
        (notification) => notification.type === 'APPLICATION',
      ).length,
      INTERVIEW: notifications.filter(
        (notification) => notification.type === 'INTERVIEW',
      ).length,
    }),
    [notifications, unreadCount],
  );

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

  const emptyState = emptyStates[filter];
  const EmptyIcon = emptyState.icon;

  if (user.role === 'RECRUITER') {
    return (
      <div className="recruiter-page mx-auto max-w-6xl space-y-6">
        <header className="relative overflow-hidden rounded-[26px] border border-[#E8E2DC] bg-[linear-gradient(120deg,#FAF7F4_0%,#FAF7F4_100%)] p-5 shadow-[0_12px_34px_rgba(38,33,30,0.05)] sm:p-7 lg:p-8">
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E2DC] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#CC4E0B]">
                <Bell aria-hidden="true" size={14} />
                Recruiter workspace
              </span>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
                Notifications
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#665C56] sm:text-base">
                Keep up with application and interview activity.
              </p>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/75 p-3.5 shadow-sm sm:min-w-48 sm:justify-start">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
                <Bell aria-hidden="true" size={19} />
              </span>
              <span>
                <span className="block text-xl font-semibold leading-6 text-[#26211E]">
                  {unreadCount}
                </span>
                <span className="block text-xs text-[#665C56]">
                  {unreadCount === 1 ? 'unread update' : 'unread updates'}
                </span>
              </span>
            </div>
          </div>
        </header>

        <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E2DC] bg-white p-4 shadow-[0_5px_18px_rgba(38,33,30,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div aria-label="Filter notifications" className="flex flex-wrap gap-2">
            {filters.map(({ value, label, icon: Icon }) => (
              <button
                aria-pressed={filter === value}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] ${
                  filter === value
                    ? 'border-[#CC4E0B] bg-[#CC4E0B] text-white'
                    : 'border-[#E8E2DC] bg-white text-[#665C56] hover:border-[#CC4E0B] hover:bg-[#FDF1E8] hover:text-[#A93E06]'
                }`}
                key={value}
                onClick={() => setFilter(value)}
                type="button"
              >
                <Icon aria-hidden="true" size={16} />
                {label}
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  filter === value ? 'bg-white/15 text-white' : 'bg-[#F4F1EE] text-[#665C56]'
                }`}>
                  {filterCounts[value]}
                </span>
              </button>
            ))}
          </div>
          <Button
            className="inline-flex min-h-10 items-center justify-center gap-2 self-start !rounded-xl !border-[#E8E2DC] !bg-white !px-4 !py-2 !font-semibold !text-[#665C56] hover:!border-[#E8E2DC] hover:!bg-[#FDF1E8] hover:!text-[#CC4E0B] disabled:!cursor-not-allowed disabled:!bg-[#E8E2DC] disabled:!text-[#91867F] disabled:!border-[#E8E2DC] disabled:!opacity-100 sm:self-auto"
            disabled={!unreadCount}
            onClick={markAllAsRead}
            type="button"
            variant="secondary"
          >
            <CheckCheck aria-hidden="true" size={17} />
            Mark all as read
          </Button>
        </div>

        <div aria-live="polite" className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#26211E]">
            {filter === 'ALL'
              ? 'Recent updates'
              : `${filters.find((item) => item.value === filter)?.label} updates`}
          </h2>
          <span className="text-xs text-[#91867F]">
            {visibleNotifications.length}{' '}
            {visibleNotifications.length === 1 ? 'notification' : 'notifications'}
          </span>
        </div>

        {visibleNotifications.length ? (
          <div className="space-y-3">
            {visibleNotifications.map((notification) => (
              <button
                className={`group flex w-full min-w-0 items-start gap-3 rounded-2xl border p-4 text-left shadow-[0_5px_18px_rgba(38,33,30,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-[#E8E2DC] hover:shadow-[0_12px_28px_rgba(38,33,30,0.07)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] sm:gap-4 sm:p-5 ${
                  notification.isRead
                    ? 'border-[#E8E2DC] bg-white'
                    : 'border-[#E8E2DC] bg-[linear-gradient(110deg,#FFFFFF_0%,#FFFFFF_72%)]'
                }`}
                key={notification.id}
                onClick={() => openNotification(notification)}
                type="button"
              >
                <NotificationIcon type={notification.type} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="break-words text-sm font-semibold text-[#26211E] sm:text-base">
                      {notification.title}
                    </span>
                    {!notification.isRead && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF1E8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#CC4E0B]">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#CC4E0B]" />
                        New
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 block break-words text-sm leading-6 text-[#665C56]">
                    {notification.message}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#91867F]">
                    <CalendarDays aria-hidden="true" size={13} />
                    {formatTimestamp(notification.createdAt)}
                  </span>
                </span>
                {!notification.isRead && (
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#CC4E0B] ring-4 ring-[#FDF1E8]">
                    <span className="sr-only">Unread</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#E8E2DC] bg-white px-5 py-12 text-center shadow-[0_5px_18px_rgba(38,33,30,0.03)] sm:py-16">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
              <EmptyIcon aria-hidden="true" size={25} />
            </span>
            <h2 className="mt-4 text-base font-semibold text-[#26211E]">
              {emptyState.title}
            </h2>
            <p className="mt-1 max-w-sm text-sm leading-6 text-[#665C56]">
              {emptyState.description}
            </p>
          </Card>
        )}
      </div>
    );
  }

  if (user.role !== 'CANDIDATE') {
    return (
      <div>
        <header className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-semibold text-ink">Notifications</h1>
          <Button
            className="self-start sm:self-auto"
            disabled={!unreadCount}
            onClick={markAllAsRead}
            type="button"
          >
            Mark all as read
          </Button>
        </header>

        <div aria-label="Filter notifications" className="mb-5 flex flex-wrap gap-2">
          {filters.map(({ value, label }) => (
            <button
              aria-pressed={filter === value}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                filter === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-[#E8E2DC] bg-white text-muted hover:border-primary hover:text-primary'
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
          <Card className="divide-y divide-[#E8E2DC] overflow-hidden">
            {visibleNotifications.map((notification) => {
              const Icon =
                notification.type === 'APPLICATION'
                  ? ClipboardList
                  : notification.type === 'INTERVIEW'
                    ? CalendarDays
                    : Bell;
              return (
                <button
                  className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-[#FDF1E8]/60 sm:px-5 ${
                    notification.isRead ? 'bg-white' : 'bg-[#FDF1E8]/50'
                  }`}
                  key={notification.id}
                  onClick={() => openNotification(notification)}
                  type="button"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF1E8] text-primary">
                    <Icon aria-hidden="true" size={18} />
                  </span>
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
              );
            })}
          </Card>
        ) : (
          <Card className="flex flex-col items-center px-5 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF1E8] text-primary">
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

  return (
    <div className="candidate-notifications-page mx-auto max-w-6xl space-y-6">
      <header className="relative overflow-hidden rounded-[26px] border border-[#E8E2DC] bg-[linear-gradient(125deg,#FAF7F4_0%,#FAF7F4_58%,#FAF7F4_100%)] p-5 shadow-[0_12px_34px_rgba(38,33,30,0.05)] sm:p-7 lg:p-8">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E8E2DC] bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#CC4E0B]">
              <Bell aria-hidden="true" size={14} />
              Candidate workspace
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#26211E] sm:text-4xl">
              Notifications
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#665C56] sm:text-base">
              Stay up to date with application and interview activity.
            </p>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/75 p-3.5 shadow-sm sm:min-w-48 sm:justify-start">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF1E8] text-[#CC4E0B]">
              <Bell aria-hidden="true" size={19} />
            </span>
            <span>
              <span className="block text-xl font-semibold leading-6 text-[#26211E]">
                {unreadCount}
              </span>
              <span className="block text-xs text-[#665C56]">
                {unreadCount === 1 ? 'unread update' : 'unread updates'}
              </span>
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E2DC] bg-white p-4 shadow-[0_5px_18px_rgba(38,33,30,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-wrap gap-2" aria-label="Filter notifications">
          {filters.map(({ value, label, icon: Icon }) => (
            <button
              aria-pressed={filter === value}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] ${
                filter === value
                  ? 'border-[#CC4E0B] bg-[#CC4E0B] text-white'
                  : 'border-[#E8E2DC] bg-white text-[#665C56] hover:border-[#CC4E0B] hover:bg-[#FDF1E8] hover:text-[#A93E06]'
              }`}
              key={value}
              onClick={() => setFilter(value)}
              type="button"
            >
              <Icon aria-hidden="true" size={16} />
              {label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  filter === value
                    ? 'bg-white/15 text-white'
                    : 'bg-[#F4F1EE] text-[#665C56]'
                }`}
              >
                {filterCounts[value]}
              </span>
            </button>
          ))}
        </div>
        <Button
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start !rounded-xl !border-[#E8E2DC] !bg-white !px-4 !py-2 !font-semibold !text-[#665C56] hover:!border-[#E8E2DC] hover:!bg-[#FDF1E8] hover:!text-[#CC4E0B] disabled:!cursor-not-allowed disabled:!bg-[#E8E2DC] disabled:!text-[#91867F] disabled:!border-[#E8E2DC] disabled:!opacity-100 sm:self-auto"
          disabled={!unreadCount}
          onClick={markAllAsRead}
          type="button"
        >
          <CheckCheck aria-hidden="true" size={17} />
          Mark all as read
        </Button>
      </div>

      <div aria-live="polite" className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[#26211E]">
          {filter === 'ALL'
            ? 'Recent updates'
            : `${filters.find((item) => item.value === filter)?.label} updates`}
        </h2>
        <span className="text-xs text-[#91867F]">
          {visibleNotifications.length}{' '}
          {visibleNotifications.length === 1 ? 'notification' : 'notifications'}
        </span>
      </div>

      {visibleNotifications.length ? (
        <div className="space-y-3">
          {visibleNotifications.map((notification) => (
            <button
              className={`group flex w-full min-w-0 items-start gap-3 rounded-2xl border p-4 text-left shadow-[0_5px_18px_rgba(38,33,30,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-[#E8E2DC] hover:shadow-[0_12px_28px_rgba(38,33,30,0.07)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2C5A7] sm:gap-4 sm:p-5 ${
                notification.isRead
                  ? 'border-[#E8E2DC] bg-white'
                  : 'border-[#E8E2DC] bg-[linear-gradient(110deg,#FFFFFF_0%,#FFFFFF_72%)]'
              }`}
              key={notification.id}
              onClick={() => openNotification(notification)}
              type="button"
            >
              <NotificationIcon type={notification.type} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="break-words text-sm font-semibold text-[#26211E] sm:text-base">
                    {notification.title}
                  </span>
                  {!notification.isRead && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF1E8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#CC4E0B]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#CC4E0B]"
                      />
                      New
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block break-words text-sm leading-6 text-[#665C56]">
                  {notification.message}
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#91867F]">
                  <CalendarDays aria-hidden="true" size={13} />
                  {formatTimestamp(notification.createdAt)}
                </span>
              </span>
              {!notification.isRead && (
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#CC4E0B] ring-4 ring-[#FDF1E8]">
                  <span className="sr-only">Unread</span>
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <Card className="flex flex-col items-center rounded-2xl border-dashed border-[#E8E2DC] bg-white px-5 py-12 text-center shadow-[0_5px_18px_rgba(38,33,30,0.03)] sm:py-16">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDF1E8] text-[#CC4E0B]">
            <EmptyIcon aria-hidden="true" size={25} />
          </span>
          <h2 className="mt-4 text-base font-semibold text-[#26211E]">
            {emptyState.title}
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-[#665C56]">
            {emptyState.description}
          </p>
        </Card>
      )}
    </div>
  );
}
