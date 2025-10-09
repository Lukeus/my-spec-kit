# Test Suite Documentation

This directory contains comprehensive tests for the My Spec Kit project. The test suite ensures quality, reliability, and correctness of all components.

## Test Structure

```
tests/
├── README.md                 # This documentation
├── setup.ts                 # Global test setup and custom matchers
├── utils/
│   └── testHelpers.ts       # Test utility functions and helpers
├── fixtures/
│   └── configs.ts           # Test data and mock configurations
├── unit/                    # Unit tests for individual components
│   ├── ConfigManager.test.ts    # Configuration management tests
│   ├── SpecKitWrapper.test.ts   # Spec-kit wrapper functionality tests
│   └── types.test.ts            # Type definitions and error handling tests
└── integration/             # Integration and end-to-end tests
    └── cli.test.ts          # CLI command integration tests
```

## Test Categories

### Unit Tests (`tests/unit/`)

- **ConfigManager.test.ts**: Tests configuration loading, saving, validation, and profile management
- **SpecKitWrapper.test.ts**: Tests core spec generation functionality, template processing, and external command execution
- **types.test.ts**: Tests custom error classes, type definitions, and error handling patterns

### Integration Tests (`tests/integration/`)

- **cli.test.ts**: Tests CLI commands, user workflows, and end-to-end functionality

### Test Utilities

- **setup.ts**: Global Jest configuration, custom matchers, and test environment setup
- **utils/testHelpers.ts**: Helper functions for creating temp directories, mock data, and common test operations
- **fixtures/configs.ts**: Sample configurations, templates, and test data

## Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode (for development)
npm run test:watch

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration
```

### Advanced Commands

```bash
# Run tests for CI/CD (with proper cleanup)
npm run test:ci

# Run comprehensive test suite with linting and formatting
npm run test:full

# Run specific test file
npm test -- tests/unit/ConfigManager.test.ts

# Run tests with verbose output
npm test -- --verbose

# Run tests matching a pattern
npm test -- --testNamePattern="should generate spec"
```

## Test Configuration

### Jest Configuration (`jest.config.js`)

- **TypeScript Support**: Uses `ts-jest` for TypeScript compilation
- **Coverage**: Configured for 80% minimum coverage across all metrics
- **Test Environment**: Node.js environment for CLI and file system testing
- **Setup Files**: Automatically loads `tests/setup.ts` for each test suite
- **Timeouts**: 10-second timeout for async operations

### Custom Matchers

The test suite includes custom Jest matchers for domain-specific assertions:

```typescript
// Path validation
expect('/absolute/path').toBeValidPath();

// File system existence
await expect('/path/to/file').toExistOnFilesystem();
```

## Mock Strategy

### External Dependencies

- **Child Processes**: Mock `child_process.spawn` for spec-kit CLI interactions
- **File System**: Use temporary directories for isolated file operations
- **Console Output**: Mock console methods to prevent test noise
- **Inquirer**: Mock interactive prompts for CLI testing

### Test Isolation

- **Temporary Directories**: Each test gets a unique temp directory
- **Clean State**: Tests clean up after themselves automatically
- **Mock Reset**: All mocks are reset between tests
- **No Shared State**: Tests don't depend on each other

## Test Patterns

### Configuration Tests

```typescript
describe('ConfigManager', () => {
  let tempDir: string;
  let configManager: ConfigManager;

  beforeEach(async () => {
    tempDir = await createTempDir();
    configManager = new ConfigManager(path.join(tempDir, 'config.yaml'));
  });

  afterEach(async () => {
    await cleanupTempDir(tempDir);
  });

  it('should load configuration', async () => {
    // Test implementation
  });
});
```

### Error Testing

```typescript
it('should handle specific error scenarios', async () => {
  try {
    await someOperation();
  } catch (error) {
    assertSpecKitWrapperError(error, 'EXPECTED_ERROR_CODE');
  }
});
```

### Async Operation Testing

```typescript
it('should handle async operations', async () => {
  const result = await asyncOperation();
  expect(result.success).toBe(true);
  expect(result.data).toBeDefined();
});
```

## Coverage Goals

The test suite aims for comprehensive coverage:

- **Lines**: ≥80%
- **Functions**: ≥80%
- **Branches**: ≥80%
- **Statements**: ≥80%

### Coverage Reports

Coverage reports are generated in multiple formats:
- **Terminal**: Summary displayed after test runs
- **HTML**: Detailed report at `coverage/lcov-report/index.html`
- **LCOV**: Machine-readable format at `coverage/lcov.info`

## Debugging Tests

### Failed Tests

1. **Check the error message**: Jest provides detailed failure information
2. **Run individual test**: `npm test -- tests/path/to/test.ts`
3. **Use verbose output**: `npm test -- --verbose`
4. **Check mock setup**: Ensure mocks are properly configured

### Common Issues

1. **File System Errors**: Check temp directory cleanup and permissions
2. **Mock Conflicts**: Ensure mocks are reset between tests
3. **Async Timing**: Verify proper await usage and timeouts
4. **Path Issues**: Use absolute paths and proper path joining

### Debug Mode

```bash
# Run with Node.js debugging
node --inspect-brk node_modules/.bin/jest --runInBand

# Run with verbose logging
DEBUG=my-spec-kit:* npm test
```

## Adding New Tests

### For New Features

1. **Create test file**: Follow naming convention `*.test.ts`
2. **Add to appropriate directory**: Unit vs integration
3. **Use existing patterns**: Follow established test structure
4. **Include edge cases**: Test both success and failure scenarios
5. **Update coverage**: Ensure new code is properly tested

### Test File Template

```typescript
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { createTempDir, cleanupTempDir } from '../utils/testHelpers';

describe('NewComponent', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await createTempDir();
    // Setup test environment
  });

  afterEach(async () => {
    await cleanupTempDir(tempDir);
    // Clean up test environment
  });

  describe('feature group', () => {
    it('should handle normal cases', () => {
      // Test implementation
    });

    it('should handle error cases', () => {
      // Error testing
    });

    it('should handle edge cases', () => {
      // Edge case testing
    });
  });
});
```

## Best Practices

### Test Writing

1. **Descriptive Names**: Use clear, descriptive test names
2. **Single Responsibility**: Each test should test one specific behavior
3. **Arrange-Act-Assert**: Structure tests with clear setup, action, and verification
4. **Error Testing**: Always test both success and failure scenarios
5. **Isolation**: Tests should not depend on each other

### Mock Usage

1. **Mock External Dependencies**: Always mock file system, network, and process operations
2. **Reset Mocks**: Clear mocks between tests to prevent interference
3. **Verify Mock Calls**: Assert that mocks are called with expected parameters
4. **Realistic Mocks**: Make mocks behave like real dependencies

### Performance

1. **Parallel Execution**: Tests run in parallel by default
2. **Cleanup**: Always clean up resources (files, processes)
3. **Timeout Management**: Use appropriate timeouts for async operations
4. **Memory Management**: Avoid memory leaks in long test runs

## CI/CD Integration

The test suite is designed for continuous integration:

### GitHub Actions

```yaml
- name: Run tests
  run: npm run test:ci

- name: Upload coverage
  uses: codecov/codecov-action@v2
  with:
    file: ./coverage/lcov.info
```

### Pre-commit Hooks

```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run validate"
    }
  }
}
```

## Maintenance

### Regular Tasks

1. **Update Dependencies**: Keep testing frameworks updated
2. **Review Coverage**: Ensure coverage remains high as code changes
3. **Refactor Tests**: Keep tests maintainable as features evolve
4. **Performance Monitoring**: Watch for slow or flaky tests

### Test Health Metrics

- **Execution Time**: Tests should complete quickly
- **Flakiness**: Tests should be deterministic
- **Coverage**: Maintain high coverage percentages
- **Clarity**: Tests should be easy to understand and maintain

---

For questions about the test suite, refer to the main project documentation or create an issue in the project repository.