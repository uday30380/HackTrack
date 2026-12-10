export const TYPE_OPTIONS = [
  { value: 'internship', label: 'Internship' },
  { value: 'hackathon', label: 'Hackathon' },
];

export const STATUS_OPTIONS = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'applied', label: 'Applied' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'selected', label: 'Selected' },
];

export const MAX_NOTES_LENGTH = 500;

export const getStatusLabel = (value) => {
  const match = STATUS_OPTIONS.find((item) => item.value === value);
  return match ? match.label : value;
};

export const getTypeLabel = (value) => {
  const match = TYPE_OPTIONS.find((item) => item.value === value);
  return match ? match.label : value;
};

export const formatDate = (value) => {
  if (!value) return 'No date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  // Format in UTC so YYYY-MM-DD deadlines do not shift by local timezone
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export const getDeadlineMeta = (value) => {
  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime())) {
    return { label: '', tone: 'normal' };
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const deadlineUtc = Date.UTC(
    deadline.getUTCFullYear(),
    deadline.getUTCMonth(),
    deadline.getUTCDate()
  );
  const diffDays = Math.round((deadlineUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: 'Past due', tone: 'muted' };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'urgent' };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'urgent' };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays} days`, tone: 'soon' };
  }
  return { label: `In ${diffDays} days`, tone: 'normal' };
};

export const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
