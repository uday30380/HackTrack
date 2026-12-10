const mongoose = require('mongoose');
const {
  APPLICATION_TYPES,
  APPLICATION_PRIORITIES,
  APPLICATION_STATUSES,
  MAX_NOTES_LENGTH,
  ALLOWED_FIELDS,
  isValidUrl,
} = require('../models/Application');

const ENUM_VALIDATIONS = [
  {
    field: 'type',
    values: APPLICATION_TYPES,
    required: true,
    requiredMessage: 'Type is required',
    invalidMessage: `Type must be one of: ${APPLICATION_TYPES.join(', ')}`,
  },
  {
    field: 'status',
    values: APPLICATION_STATUSES,
    required: false,
    invalidMessage: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
  },
  {
    field: 'priority',
    values: APPLICATION_PRIORITIES,
    required: false,
    invalidMessage: `Priority must be one of: ${APPLICATION_PRIORITIES.join(', ')}`,
  },
];

const isValidDate = (value) => {
  if (!value || typeof value === 'boolean') return false;
  if (typeof value !== 'string' && !(value instanceof Date)) return false;

  if (typeof value === 'string') {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
      return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      );
    }
  }

  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

const validateRequiredString = (value, label) => {
  if (value === undefined || value === null) return `${label} is required`;
  if (typeof value !== 'string') return `${label} must be a string`;
  if (!value.trim()) return `${label} is required`;
  return null;
};

const validateApplicationFields = (data, { partial = false } = {}) => {
  const errors = {};

  if (!partial || data.title !== undefined) {
    const error = validateRequiredString(data.title, 'Title');
    if (error) errors.title = error;
  }

  for (const { field, values, required, requiredMessage, invalidMessage } of ENUM_VALIDATIONS) {
    const shouldCheck = (required && !partial) || data[field] !== undefined;
    if (!shouldCheck) continue;

    if (required && !data[field]) {
      errors[field] = requiredMessage;
    } else if (!values.includes(data[field])) {
      errors[field] = invalidMessage;
    }
  }

  if (!partial || data.organization !== undefined) {
    const error = validateRequiredString(data.organization, 'Organization');
    if (error) errors.organization = error;
  }

  if (!partial || data.deadline !== undefined) {
    if (!data.deadline) {
      errors.deadline = 'Deadline is required';
    } else if (!isValidDate(data.deadline)) {
      errors.deadline = 'Deadline must be a valid date';
    }
  }

  if (data.link !== undefined && data.link !== null) {
    if (typeof data.link !== 'string') {
      errors.link = 'Link must be a string';
    } else if (data.link.trim() && !isValidUrl(data.link.trim())) {
      errors.link = 'Link must be a valid URL starting with http:// or https://';
    }
  }

  if (data.notes !== undefined && data.notes !== null) {
    if (typeof data.notes !== 'string') {
      errors.notes = 'Notes must be a string';
    } else if (data.notes.trim().length > MAX_NOTES_LENGTH) {
      errors.notes = `Notes cannot exceed ${MAX_NOTES_LENGTH} characters`;
    }
  }

  return errors;
};

const validateApplication = (partial = false) => (req, res, next) => {
  if (Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Request body must be a JSON object',
      errors: {},
    });
  }

  const data = req.body && typeof req.body === 'object' ? req.body : {};

  if (partial && !ALLOWED_FIELDS.some((field) => data[field] !== undefined)) {
    return res.status(400).json({
      success: false,
      message: 'At least one valid field is required to update',
      errors: {},
    });
  }

  const errors = validateApplicationFields(data, { partial });

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  next();
};

const validateObjectId = (req, res, next) => {
  const { id } = req.params;
  // Mongoose considers any 12-char string valid, so also require 24 hex characters
  const isValidHexId = mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(id);

  if (!isValidHexId) {
    return res.status(400).json({
      success: false,
      message: 'Invalid application ID format',
      errors: { id: 'Must be a valid 24-character MongoDB ObjectId' },
    });
  }

  next();
};

module.exports = {
  validateCreateApplication: validateApplication(false),
  validateUpdateApplication: validateApplication(true),
  validateObjectId,
};
