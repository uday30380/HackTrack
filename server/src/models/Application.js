const mongoose = require('mongoose');

const APPLICATION_TYPES = ['internship', 'hackathon'];
const APPLICATION_PRIORITIES = ['low', 'medium', 'high'];
const APPLICATION_STATUSES = [
  'wishlist',
  'applied',
  'in-progress',
  'shortlisted',
  'rejected',
  'selected',
];
const MAX_NOTES_LENGTH = 500;
const ALLOWED_FIELDS = [
  'title',
  'type',
  'organization',
  'status',
  'priority',
  'deadline',
  'link',
  'notes',
];

const isValidUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const applicationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: {
        values: APPLICATION_TYPES,
        message: 'Type must be internship or hackathon',
      },
    },
    organization: {
      type: String,
      required: [true, 'Organization is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: 'Status must be a valid application stage',
      },
      default: 'wishlist',
    },
    priority: {
      type: String,
      enum: {
        values: APPLICATION_PRIORITIES,
        message: 'Priority must be low, medium, or high',
      },
      default: 'medium',
    },
    deadline: {
      type: Date,
      required: [true, 'Deadline is required'],
    },
    link: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || isValidUrl(value),
        message: 'Link must be a valid URL starting with http:// or https://',
      },
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [MAX_NOTES_LENGTH, `Notes cannot exceed ${MAX_NOTES_LENGTH} characters`],
    },
  },
  {
    timestamps: true,
  }
);

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
module.exports.APPLICATION_TYPES = APPLICATION_TYPES;
module.exports.APPLICATION_PRIORITIES = APPLICATION_PRIORITIES;
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
module.exports.MAX_NOTES_LENGTH = MAX_NOTES_LENGTH;
module.exports.ALLOWED_FIELDS = ALLOWED_FIELDS;
module.exports.isValidUrl = isValidUrl;
