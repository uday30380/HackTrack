import { useCallback, useEffect, useState } from 'react';
import { getApplications } from '../api/applications';
import ApplicationCard from '../components/ApplicationCard';
import StateMessage from '../components/StateMessage';
import {
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
} from '../components/applicationMeta';

function ApplicationsPage({
  refreshKey,
  initialStatusFilter = '',
  onClearInitialStatus,
  onAddClick,
  onEdit,
  onDelete,
}) {
  const [applications, setApplications] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('-createdAt');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
      onClearInitialStatus();
    }
  }, [initialStatusFilter, onClearInitialStatus]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await getApplications({
        type: typeFilter,
        status: statusFilter,
        priority: priorityFilter,
        sort: sortBy,
        search: debouncedSearch,
      });
      setApplications(items);
    } catch (err) {
      setError(err.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, priorityFilter, sortBy, debouncedSearch]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications, refreshKey]);

  const hasActiveFilters = Boolean(
    typeFilter || statusFilter || priorityFilter || searchInput.trim() || sortBy !== '-createdAt'
  );

  const handleClearFilters = () => {
    setTypeFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setSortBy('-createdAt');
    setSearchInput('');
    setDebouncedSearch('');
  };

  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <h2>All Applications</h2>
          <p className="section-subtitle">
            Filter by type, status, or priority, or search by title and organization.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onAddClick}>
          + Add Application
        </button>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          aria-label="Search applications"
          placeholder="Search title or organization..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="filter-search"
        />

        <select
          aria-label="Filter by type"
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value)}
          className="filter-select"
        >
          <option value="">All types</option>
          {TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="filter-select"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value)}
          className="filter-select"
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort by"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
          className="filter-select"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              Sort: {option.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <StateMessage type="loading" message="Loading applications..." />
      ) : error ? (
        <StateMessage
          type="error"
          title="Could not load applications"
          message={error}
          actionLabel="Retry"
          onAction={loadApplications}
        />
      ) : applications.length === 0 ? (
        <StateMessage
          type="empty"
          title={hasActiveFilters ? 'No matching applications' : 'No applications yet'}
          message={
            hasActiveFilters
              ? 'Try adjusting or clearing your search and filters.'
              : 'Add your first internship or hackathon application to get started.'
          }
          actionLabel={hasActiveFilters ? 'Clear filters' : '+ Add Application'}
          onAction={hasActiveFilters ? handleClearFilters : onAddClick}
        />
      ) : (
        <div className="cards-grid">
          {applications.map((item) => (
            <ApplicationCard
              key={item._id}
              application={item}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default ApplicationsPage;
