const Application = require('../models/Application');

const ALLOWED_FIELDS = ['title', 'type', 'organization', 'status', 'deadline', 'link', 'notes'];

const pickApplicationFields = (body = {}) => {
  const payload = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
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

const getApplications = async (req, res, next) => {
  try {
    const { type, status, search } = req.query;
    const filter = {};

    if (type) {
      filter.type = type;
    }

    if (status) {
      filter.status = status;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: searchRegex }, { organization: searchRegex }];
    }

    const applications = await Application.find(filter).sort({ deadline: 1, createdAt: -1 });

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
    // Use UTC day boundaries so deadlines dated today are included regardless of server time
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    const sevenDaysLater = new Date(startOfToday);
    sevenDaysLater.setUTCDate(sevenDaysLater.getUTCDate() + 7);
    sevenDaysLater.setUTCHours(23, 59, 59, 999);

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
