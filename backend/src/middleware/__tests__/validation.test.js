import { jest } from '@jest/globals';
import { validationResult } from 'express-validator';
import { 
  validateTaskCreation, 
  validateTaskRun, 
  validateTaskId, 
  validateFilePath 
} from '../validation.js';

// Mock express-validator
jest.unstable_mockModule('express-validator', () => ({
  validationResult: jest.fn(),
  body: jest.fn(() => jest.fn()),
  param: jest.fn(() => jest.fn()),
  query: jest.fn(() => jest.fn())
}));

describe('Validation Middleware', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    mockReq = {
      body: {},
      params: {},
      query: {}
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
  });

  describe('validateTaskCreation', () => {
    it('should pass validation with valid task description', () => {
      mockReq.body = {
        description: 'Create a new project with React and Node.js'
      };

      validationResult.mockReturnValue({
        isEmpty: () => true,
        array: () => []
      });

      validateTaskCreation[1](mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should fail validation with missing description', () => {
      mockReq.body = {};

      validationResult.mockReturnValue({
        isEmpty: () => false,
        array: () => [{ msg: 'Description is required', param: 'description' }]
      });

      validateTaskCreation[1](mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        errors: [{ msg: 'Description is required', param: 'description' }]
      });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateTaskRun', () => {
    it('should pass validation with valid max_steps', () => {
      mockReq.body = {
        max_steps: 5
      };

      validationResult.mockReturnValue({
        isEmpty: () => true,
        array: () => []
      });

      validateTaskRun[1](mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should pass validation with string max_steps', () => {
      mockReq.body = {
        max_steps: '10'
      };

      validationResult.mockReturnValue({
        isEmpty: () => true,
        array: () => []
      });

      validateTaskRun[1](mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation with invalid max_steps', () => {
      mockReq.body = {
        max_steps: 'invalid'
      };

      validationResult.mockReturnValue({
        isEmpty: () => false,
        array: () => [{ msg: 'max_steps must be a number', param: 'max_steps' }]
      });

      validateTaskRun[1](mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateTaskId', () => {
    it('should pass validation with valid task ID', () => {
      mockReq.params = {
        id: '94661562-2bd4-42cd-b6db-ef6ec58d5b71'
      };

      validationResult.mockReturnValue({
        isEmpty: () => true,
        array: () => []
      });

      validateTaskId[1](mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation with invalid task ID', () => {
      mockReq.params = {
        id: 'invalid-id'
      };

      validationResult.mockReturnValue({
        isEmpty: () => false,
        array: () => [{ msg: 'Invalid task ID format', param: 'id' }]
      });

      validateTaskId[1](mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('validateFilePath', () => {
    it('should pass validation with safe file path', () => {
      mockReq.params = {
        filename: 'test-file.js'
      };

      validationResult.mockReturnValue({
        isEmpty: () => true,
        array: () => []
      });

      validateFilePath[1](mockReq, mockRes, mockNext);

      expect(mockNext).toHaveBeenCalled();
    });

    it('should fail validation with unsafe file path', () => {
      mockReq.params = {
        filename: '../sensitive-file'
      };

      validationResult.mockReturnValue({
        isEmpty: () => false,
        array: () => [{ msg: 'Invalid file path', param: 'filename' }]
      });

      validateFilePath[1](mockReq, mockRes, mockNext);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});
