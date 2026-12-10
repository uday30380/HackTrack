import { useCallback, useEffect, useState } from 'react';
import { getApplications, getUpcomingApplications } from '../api/applications';
import StateMessage from '../components/StateMessage';
import { StatusBadge, TypeBadge } from '../components/StatusBadge';
import { STATUS_OPTIONS, formatDate, getDeadlineMeta } from '../components/applicationMeta';

function DashboardPage({ refreshKey, onSelectStatus, onAddClick, onEdit, onDelete }) {
  const [applications, setApplications] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [allItems, upcomingItems] = await Promise.all([
        getApplications(),
        getUpcomingApplications(),
      ]);
      setApplications(allItems);
      setUpcoming(upcomingItems);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshKey]);

  const statusCounts = STATUS_OPTIONS.reduce((acc, option) => {
    acc[option.value] = 0;
    return acc;
  }, {});

  for (const item of applications) {
    if (Object.hasOwn(statusCounts, item.status)) {
      statusCounts[item.status] += 1;
    }
  }

  if (loading) {
    return (
      <section className="page-section">
        <StateMessage type="loading" message="Loading dashboard overview..." />
      </section>
    );
  }

  if (error) {
    return (
      <section className="page-section">
        <StateMessage
          type="error"
          title="Could not load dashboard"
          message={error}
          actionLabel="Retry"
          onAction={loadDashboard}
        />
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="page-section">
        <div className="section-header">
          <div>
            <h2>Dashboard Overview</h2>
            <p className="section-subtitle">
              Tracking <strong>{applications.length}</strong> total{' '}
              {applications.length === 1 ? 'application' : 'applications'}
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onAddClick}>
            + Add New
          </button>
        </div>

        <div className="stats-grid">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`stat-card stat-${option.value}`}
              onClick={() => onSelectStatus(option.value)}
            >
              <span className="stat-label">{option.label}</span>
              <span className="stat-value">{statusCounts[option.value]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="page-section">
        <div className="section-header">
          <div>
            <h2>Upcoming Deadlines (Next 7 Days)</h2>
            <p className="section-subtitle">
              Deadlines sorted chronologically so you can prioritize what is due first.
            </p>
          </div>
        </div>

        {applications.length === 0 ? (
          <StateMessage
            type="empty"
            title="No applications tracked yet"
            message="Start by adding an internship application or hackathon deadline."
            actionLabel="+ Add Application"
            onAction={onAddClick}
          />
        ) : upcoming.length === 0 ? (
          <StateMessage
            type="empty"
            title="No deadlines in the next 7 days"
            message="You have no applications due this week. Add a new one or review all tracked items."
            actionLabel="View All Applications"
            onAction={() => onSelectStatus('')}
          />
        ) : (
          <div className="upcoming-list">
            {upcoming.map((item) => {
              const deadlineMeta = getDeadlineMeta(item.deadline);
              return (
                <article key={item._id} className="card upcoming-row">
                  <div className="upcoming-info">
                    <div className="badge-group">
                      <TypeBadge type={item.type} />
                      <StatusBadge status={item.status} />
                      {deadlineMeta.label && (
                        <span className={`deadline-pill tone-${deadlineMeta.tone}`}>
                          {deadlineMeta.label}
                        </span>
                      )}
                    </div>
                    <h3 className="upcoming-title">{item.title}</h3>
                    <p className="upcoming-meta">
                      {item.organization} · Due {formatDate(item.deadline)}
                    </p>
                  </div>

                  <div className="upcoming-actions">
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        Apply Link ↗
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDelete(item)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
