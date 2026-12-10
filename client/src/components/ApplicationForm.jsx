import { useEffect, useState } from 'react';
import {
  MAX_NOTES_LENGTH,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  isValidHttpUrl,
  toDateInputValue,
} from './applicationMeta';

const EMPTY_FORM = {
  title: '',
  type: 'internship',
  organization: '',
  status: 'wishlist',
  priority: 'medium',
  deadline: '',
  link: '',
  notes: '',
};

const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required';
  }

  if (!TYPE_OPTIONS.some((item) => item.value === values.type)) {
    errors.type = 'Please select internship or hackathon';
  }

  if (!values.organization.trim()) {
    errors.organization = 'Organization is required';
  }

  if (!STATUS_OPTIONS.some((item) => item.value === values.status)) {
    errors.status = 'Please select a valid status';
  }

  if (!PRIORITY_OPTIONS.some((item) => item.value === values.priority)) {
    errors.priority = 'Please select a valid priority';
  }

  if (!values.deadline) {
    errors.deadline = 'Deadline is required';
  }

  if (values.link.trim() && !isValidHttpUrl(values.link.trim())) {
    errors.link = 'Enter a valid URL starting with http:// or https://';
  }

  if (values.notes.trim().length > MAX_NOTES_LENGTH) {
    errors.notes = `Notes cannot exceed ${MAX_NOTES_LENGTH} characters`;
  }

  return errors;
};

function ApplicationForm({ initialData, onClose, onSubmit }) {
  const isEditing = Boolean(initialData?._id);
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setValues({
        title: initialData.title || '',
        type: initialData.type || 'internship',
        organization: initialData.organization || '',
        status: initialData.status || 'wishlist',
        priority: initialData.priority || 'medium',
        deadline: toDateInputValue(initialData.deadline),
        link: initialData.link || '',
        notes: initialData.notes || '',
      });
    } else {
      setValues(EMPTY_FORM);
    }
    setFieldErrors({});
    setFormError('');
  }, [initialData]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const clientErrors = validateForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        type: values.type,
        organization: values.organization.trim(),
        status: values.status,
        priority: values.priority,
        deadline: values.deadline,
        link: values.link.trim(),
        notes: values.notes.trim(),
      });
    } catch (error) {
      setFormError(error.message || 'Could not save application');
      if (error.errors && Object.keys(error.errors).length > 0) {
        setFieldErrors(error.errors);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-form-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="application-form-title" className="modal-title">
            {isEditing ? 'Edit Application' : 'Add Application'}
          </h2>
          <button
            type="button"
            className="icon-close-btn"
            aria-label="Close form"
            onClick={onClose}
            disabled={isSubmitting}
          >
            ×
          </button>
        </div>

        {formError && (
          <div className="alert-error" role="alert">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="app-form" noValidate>
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              id="title"
              name="title"
              type="text"
              placeholder="e.g. Backend Engineering Intern"
              value={values.title}
              onChange={handleChange}
              className={fieldErrors.title ? 'input-error' : ''}
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="type">Type *</label>
              <select
                id="type"
                name="type"
                value={values.type}
                onChange={handleChange}
                className={fieldErrors.type ? 'input-error' : ''}
              >
                {TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.type && <p className="field-error">{fieldErrors.type}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={values.status}
                onChange={handleChange}
                className={fieldErrors.status ? 'input-error' : ''}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.status && <p className="field-error">{fieldErrors.status}</p>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="organization">Organization *</label>
              <input
                id="organization"
                name="organization"
                type="text"
                placeholder="e.g. Stripe or MLH"
                value={values.organization}
                onChange={handleChange}
                className={fieldErrors.organization ? 'input-error' : ''}
              />
              {fieldErrors.organization && (
                <p className="field-error">{fieldErrors.organization}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="deadline">Deadline *</label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                value={values.deadline}
                onChange={handleChange}
                className={fieldErrors.deadline ? 'input-error' : ''}
              />
              {fieldErrors.deadline && <p className="field-error">{fieldErrors.deadline}</p>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="priority">Priority</label>
            <select
              id="priority"
              name="priority"
              value={values.priority}
              onChange={handleChange}
              className={fieldErrors.priority ? 'input-error' : ''}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.priority && <p className="field-error">{fieldErrors.priority}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="link">Application Link</label>
            <input
              id="link"
              name="link"
              type="text"
              placeholder="https://example.com/apply"
              value={values.link}
              onChange={handleChange}
              className={fieldErrors.link ? 'input-error' : ''}
            />
            {fieldErrors.link && <p className="field-error">{fieldErrors.link}</p>}
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="notes">Notes</label>
              <span className="char-count">
                {values.notes.trim().length} / {MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="notes"
              name="notes"
              rows="3"
              placeholder="Referral contact, assessment link, team details..."
              value={values.notes}
              onChange={handleChange}
              className={fieldErrors.notes ? 'input-error' : ''}
            />
            {fieldErrors.notes && <p className="field-error">{fieldErrors.notes}</p>}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ApplicationForm;
