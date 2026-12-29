import Badge from './Badge.jsx';

const statusStyles = {
  APPLIED: {
    label: 'Applied',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
  UNDER_REVIEW: {
    label: 'Under review',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
  IN_REVIEW: {
    label: 'Under review',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
  SHORTLISTED: {
    label: 'Shortlisted',
    className: '!bg-[#FDF1E8] !text-[#A93E06]',
  },
  INTERVIEW: {
    label: 'Interview scheduled',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
  INTERVIEW_SCHEDULED: {
    label: 'Interview scheduled',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
  HIRED: {
    label: 'Selected',
    className: '!bg-[#FDF1E8] !text-[#A93E06]',
  },
  SELECTED: {
    label: 'Selected',
    className: '!bg-[#FDF1E8] !text-[#A93E06]',
  },
  REJECTED: {
    label: 'Rejected',
    className: '!bg-[#FCEEEB] !text-[#9E2105]',
  },
  WITHDRAWN: {
    label: 'Withdrawn',
    className: '!bg-[#F4F1EE] !text-[#4A423D]',
  },
};

const neutralStatusClassName = '!bg-[#F4F1EE] !text-[#4A423D]';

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
