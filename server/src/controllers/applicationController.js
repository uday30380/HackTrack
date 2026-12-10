const Application = require('../models/Application');
const {
  APPLICATION_TYPES,
  APPLICATION_PRIORITIES,
  APPLICATION_STATUSES,
} = Application;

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

const normalizeDeadline = (value) => {
  // Store date-only strings at noon UTC so the calendar day stays the same across timezones
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  return value;
};

const pickApplicationFields = (body = {}) => {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = field === 'deadline' ? normalizeDeadline(body[field]) : body[field];
    }
  }
  return payload;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createNotFoundError = () => {
  const error = new Error('Application not found');
  error.statusCode = 404;
  return error;
};

const QUERY_FILTERS = [
  {
    key: 'type',
    allowed: APPLICATION_TYPES,
    message: 'Type must be internship or hackathon',
  },
  {
    key: 'status',
    allowed: APPLICATION_STATUSES,
    message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
  },
  {
    key: 'priority',
    allowed: APPLICATION_PRIORITIES,
    message: 'Priority must be low, medium or high',
  },
];

const SORT_MAP = {
  deadline: { deadline: 1, createdAt: -1 },
  '-deadline': { deadline: -1, createdAt: -1 },
  '-createdAt': { createdAt: -1 },
};

const getApplications = async (req, res, next) => {
  try {
    const { search, sort } = req.query;
    const filter = {};
    const queryErrors = {};

    for (const { key, allowed, message } of QUERY_FILTERS) {
      const value = req.query[key];
      if (value !== undefined && value !== '') {
        if (typeof value !== 'string' || !allowed.includes(value)) {
          queryErrors[key] = message;
        } else {
          filter[key] = value;
        }
      }
    }

    let sortOption = SORT_MAP['-createdAt'];
    if (sort !== undefined && sort !== '') {
      if (typeof sort !== 'string' || !Object.hasOwn(SORT_MAP, sort)) {
        queryErrors.sort = 'Sort must be deadline, -deadline or -createdAt';
      } else {
        sortOption = SORT_MAP[sort];
      }
    }

    if (Object.keys(queryErrors).length > 0) {
      const error = new Error('Invalid query parameters');
      error.statusCode = 400;
      error.errors = queryErrors;
      return next(error);
    }

    if (search && typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: searchRegex }, { organization: searchRegex }];
    }

    const applications = await Application.find(filter).sort(sortOption);

    res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

const getUpcomingApplications = async (req, res, next) => {
  try {
    // Use local day boundaries so upcoming deadlines match the user's current calendar day
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(startOfToday);
    sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    sevenDaysLater.setHours(23, 59, 59, 999);

    const applications = await Application.find({
      deadline: { $gte: startOfToday, $lte: sevenDaysLater },
    }).sort({ deadline: 1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

const getApplicationById = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return next(createNotFoundError());
    }

    res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

const createApplication = async (req, res, next) => {
  try {
    const payload = pickApplicationFields(req.body);
    const application = await Application.create(payload);

    res.status(201).json({
      success: true,
      message: 'Application created successfully',
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

const updateApplication = async (req, res, next) => {
  try {
    const payload = pickApplicationFields(req.body);
    const application = await Application.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });

    if (!application) {
      return next(createNotFoundError());
    }

    res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

const deleteApplication = async (req, res, next) => {
  try {
    const application = await Application.findByIdAndDelete(req.params.id);

    if (!application) {
      return next(createNotFoundError());
    }

    res.status(200).json({
      success: true,
      message: 'Application deleted successfully',
      data: application,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getApplications,
  getUpcomingApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
};
