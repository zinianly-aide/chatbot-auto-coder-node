// Test setup file for Jest
const { jest } = require('@jest/globals');

// Global test setup
global.jest = jest;

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '8002';
process.env.DEEPSEEK_API_KEY = 'test-api-key';
process.env.MCP_BASE_URL = 'http://localhost:9000';

// Mock console methods to reduce noise during tests
global.console = {
  ...console,
  // Uncomment to see log messages during tests
  // log: jest.fn(),
  // info: jest.fn(),
  // warn: jest.fn(),
  error: jest.fn(),
};
