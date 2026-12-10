import { getStatusLabel, getTypeLabel } from './applicationMeta';

export function TypeBadge({ type }) {
  return <span className={`badge badge-type-${type}`}>{getTypeLabel(type)}</span>;
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-status-${status}`}>{getStatusLabel(status)}</span>;
}
