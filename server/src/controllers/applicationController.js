const Application = require('../models/Application');
const {
  APPLICATION_TYPES,
  APPLICATION_PRIORITIES,
  APPLICATION_STATUSES,
  ALLOWED_FIELDS,
} = Application;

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

// Whitelist map prevents raw query strings from reaching Mongoose .sort()
const SORT_MAP = {
  deadline: { deadline: 1, createdAt: -1 },
  '-deadline': { deadline: -1, createdAt: -1 },
  '-createdAt': { createdAt: -1 },
};

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const createHttpError = (message, statusCode, errors = {}) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.errors = errors;
  return error;
};

const ensureApplicationExists = (application) => {
  if (!application) {
    throw createHttpError('Application not found', 404);
  }
  return application;
};

const normalizeDeadline = (value) => {
  // Store date-only strings at noon UTC so the calendar day stays the same across timezones
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  return value;
};

const buildApplicationPayload = (body = {}) => {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = field === 'deadline' ? normalizeDeadline(body[field]) : body[field];
    }
  }
  return payload;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseListQuery = (query = {}) => {
  const parsed = {};
  const queryErrors = {};

  for (const { key, allowed, message } of QUERY_FILTERS) {
    const value = query[key];
    if (value !== undefined && value !== '') {
      if (typeof value !== 'string' || !allowed.includes(value)) {
        queryErrors[key] = message;
      } else {
        parsed[key] = value;
      }
    }
  }

  let sortOption = SORT_MAP['-createdAt'];
  if (query.sort !== undefined && query.sort !== '') {
    if (typeof query.sort !== 'string' || !Object.hasOwn(SORT_MAP, query.sort)) {
      queryErrors.sort = 'Sort must be deadline, -deadline or -createdAt';
    } else {
      sortOption = SORT_MAP[query.sort];
    }
  }

  if (Object.keys(queryErrors).length > 0) {
    throw createHttpError('Invalid query parameters', 400, queryErrors);
  }

  return {
    ...parsed,
    search: typeof query.search === 'string' ? query.search.trim() : '',
    sortOption,
  };
};

const buildApplicationFilter = ({ type, status, priority, search }) => {
  const filter = {};
  if (type) filter.type = type;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  if (search) {
    const searchRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: searchRegex }, { organization: searchRegex }];
  }

  return filter;
};

const getApplications = asyncHandler(async (req, res) => {
  const { sortOption, ...queryParams } = parseListQuery(req.query);
  const filter = buildApplicationFilter(queryParams);
  const applications = await Application.find(filter).sort(sortOption);

  res.status(200).json({
    success: true,
    count: applications.length,
    data: applications,
  });
});

const getUpcomingApplications = asyncHandler(async (req, res) => {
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
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = ensureApplicationExists(await Application.findById(req.params.id));

  res.status(200).json({
    success: true,
    data: application,
  });
});

const createApplication = asyncHandler(async (req, res) => {
  const payload = buildApplicationPayload(req.body);
  const application = await Application.create(payload);

  res.status(201).json({
    success: true,
    message: 'Application created successfully',
    data: application,
  });
});

const updateApplication = asyncHandler(async (req, res) => {
  const payload = buildApplicationPayload(req.body);
  const application = ensureApplicationExists(
    await Application.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    })
  );

  res.status(200).json({
    success: true,
    message: 'Application updated successfully',
    data: application,
  });
});

const deleteApplication = asyncHandler(async (req, res) => {
  const application = ensureApplicationExists(await Application.findByIdAndDelete(req.params.id));

  res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
    data: application,
  });
});

module.exports = {
  getApplications,
  getUpcomingApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
};
