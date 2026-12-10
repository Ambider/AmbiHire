import Badge from './Badge.jsx';

const statusStyles = {
  APPLIED: {
    label: 'Applied',
    className: '!bg-[#DBEAFE] !text-[#1D4ED8]',
  },
  UNDER_REVIEW: {
    label: 'Under review',
    className: '!bg-[#FEF3C7] !text-[#B45309]',
  },
  IN_REVIEW: {
    label: 'Under review',
    className: '!bg-[#FEF3C7] !text-[#B45309]',
  },
  SHORTLISTED: {
    label: 'Shortlisted',
    className: '!bg-[#F3E8FF] !text-[#7E22CE]',
  },
  INTERVIEW: {
    label: 'Interview scheduled',
    className: '!bg-[#CCFBF1] !text-[#0F766E]',
  },
  INTERVIEW_SCHEDULED: {
    label: 'Interview scheduled',
    className: '!bg-[#CCFBF1] !text-[#0F766E]',
  },
  HIRED: {
    label: 'Selected',
    className: '!bg-[#DCFCE7] !text-[#15803D]',
  },
  SELECTED: {
    label: 'Selected',
    className: '!bg-[#DCFCE7] !text-[#15803D]',
  },
  REJECTED: {
    label: 'Rejected',
    className: '!bg-[#FEE2E2] !text-[#B91C1C]',
  },
  WITHDRAWN: {
    label: 'Withdrawn',
    className: '!bg-[#F1F5F9] !text-[#475569]',
  },
};

const neutralStatusClassName = '!bg-[#F1F5F9] !text-[#475569]';

export default function ApplicationStatusBadge({ status }) {
  const rawStatus = String(status ?? '').trim();
  const normalizedStatus = rawStatus.toUpperCase().replace(/[\s_-]+/g, '_');
  const isKnownStatus = Object.prototype.hasOwnProperty.call(
    statusStyles,
    normalizedStatus,
  );
  const statusStyle = isKnownStatus ? statusStyles[normalizedStatus] : null;
  const label =
    statusStyle?.label ||
    (rawStatus
      ? rawStatus
          .replace(/[\s_-]+/g, ' ')
          .toLowerCase()
          .replace(/\b\w/g, (letter) => letter.toUpperCase())
      : 'Status unavailable');

  return (
    <Badge
      className={`!rounded-full !px-2.5 !py-1 !font-medium ${
        statusStyle?.className || neutralStatusClassName
      }`}
    >
      {label}
    </Badge>
  );
}
