const express = require('express');
const {
  getApplications,
  getUpcomingApplications,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
} = require('../controllers/applicationController');
const {
  validateCreateApplication,
  validateUpdateApplication,
  validateObjectId,
} = require('../middleware/validate');

const router = express.Router();

// Declare /upcoming before /:id so "upcoming" is not matched as an ObjectId param
router.get('/upcoming', getUpcomingApplications);

router
  .route('/')
  .get(getApplications)
  .post(validateCreateApplication, createApplication);

router
  .route('/:id')
  .get(validateObjectId, getApplicationById)
  .put(validateObjectId, validateUpdateApplication, updateApplication)
  .delete(validateObjectId, deleteApplication);

module.exports = router;
