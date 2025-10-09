import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';

// Global test setup
beforeEach(() => {
  // Mock console methods to reduce noise during tests
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  // Restore console methods
  jest.restoreAllMocks();
});

// Global test utilities
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidPath(): R;
      toExistOnFilesystem(): R;
    }
  }
}

// Custom Jest matchers
expect.extend({
  toBeValidPath(received: string) {
    const pass = typeof received === 'string' && path.isAbsolute(received);
    
    return {
      message: () => `expected ${received} ${pass ? 'not ' : ''}to be a valid absolute path`,
      pass,
    };
  },

  async toExistOnFilesystem(received: string) {
    const pass = await fs.pathExists(received);
    
    return {
      message: () => `expected path ${received} ${pass ? 'not ' : ''}to exist on filesystem`,
      pass,
    };
  },
});

// Set up temporary directory for tests
export const TEST_TEMP_DIR = path.join(os.tmpdir(), 'my-spec-kit-tests');

beforeAll(async () => {
  await fs.ensureDir(TEST_TEMP_DIR);
});

afterAll(async () => {
  if (await fs.pathExists(TEST_TEMP_DIR)) {
    await fs.remove(TEST_TEMP_DIR);
  }
});