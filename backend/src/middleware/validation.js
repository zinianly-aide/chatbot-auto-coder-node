import { body, param, validationResult } from 'express-validator';
import { AppError } from './errorHandler.js';

// Middleware to check validation results
export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => err.msg).join(', ');
    throw new AppError(errorMessages, 400);
  }
  next();
}

// Validation rules for task creation
export const validateTaskCreation = [
  body('description')
    .trim()
    .notEmpty().withMessage('Task description is required')
    .isLength({ min: 5, max: 5000 }).withMessage('Description must be between 5 and 5000 characters')
    .escape(),
  validate
];

// Validation rules for task run
export const validateTaskRun = [
  param('id')
    .isUUID().withMessage('Invalid task ID format'),
  body('max_steps')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('max_steps must be between 1 and 100'),
  body('allow_danger')
    .optional()
    .isBoolean().withMessage('allow_danger must be a boolean'),
  validate
];

// Validation rules for task ID parameter
export const validateTaskId = [
  param('id')
    .isUUID().withMessage('Invalid task ID format'),
  validate
];

// Validation rules for file path
export const validateFilePath = [
  param('filename')
    .trim()
    .notEmpty().withMessage('Filename is required')
    .matches(/^[a-zA-Z0-9._\-\/]+$/).withMessage('Invalid filename format')
    .custom((value) => {
      // Prevent directory traversal
      if (value.includes('..')) {
        throw new Error('Directory traversal is not allowed');
      }
      return true;
    }),
  validate
];
