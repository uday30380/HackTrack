import { PriorityBadge, StatusBadge, TypeBadge } from './StatusBadge';
import { formatDate, getDeadlineMeta } from './applicationMeta';

function ApplicationCard({ application, onEdit, onDelete }) {
  const deadlineMeta = getDeadlineMeta(application.deadline);

  return (
    <article className="card app-card">
      <div className="app-card-top">
        <div className="badge-group">
          <TypeBadge type={application.type} />
          <StatusBadge status={application.status} />
          <PriorityBadge priority={application.priority} />
        </div>
        {deadlineMeta.label && (
          <span className={`deadline-pill tone-${deadlineMeta.tone}`}>
            {deadlineMeta.label}
          </span>
        )}
      </div>

      <h3 className="app-card-title">{application.title}</h3>
      <p className="app-card-org">{application.organization}</p>

      <div className="app-card-meta">
        <span>Deadline: {formatDate(application.deadline)}</span>
        {application.link && (
          <a
            href={application.link}
            target="_blank"
            rel="noopener noreferrer"
            className="ext-link"
          >
            Open link ↗
          </a>
        )}
      </div>

      {application.notes && <p className="app-card-notes">{application.notes}</p>}

      <div className="app-card-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onEdit(application)}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn btn-danger-outline btn-sm"
          onClick={() => onDelete(application)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

export default ApplicationCard;
