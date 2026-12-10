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

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest added' },
  { value: 'deadline', label: 'Deadline soonest' },
  { value: '-deadline', label: 'Deadline latest' },
];

export const MAX_NOTES_LENGTH = 500;

const findOptionLabel = (options, value) => {
  const match = options.find((item) => item.value === value);
  return match ? match.label : value;
};

export const getStatusLabel = (value) => findOptionLabel(STATUS_OPTIONS, value);

export const getTypeLabel = (value) => findOptionLabel(TYPE_OPTIONS, value);

export const getPriorityLabel = (value) => findOptionLabel(PRIORITY_OPTIONS, value);

export const formatDate = (value) => {
  if (!value) return 'No date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDeadlineMeta = (value) => {
  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime())) {
    return { label: '', tone: 'normal' };
  }

  const now = new Date();
  const todayLocal = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const deadlineLocal = Date.UTC(
    deadline.getFullYear(),
    deadline.getMonth(),
    deadline.getDate()
  );
  const diffDays = Math.round((deadlineLocal - todayLocal) / (1000 * 60 * 60 * 24));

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
