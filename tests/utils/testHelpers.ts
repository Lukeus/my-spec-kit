import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import * as yaml from 'yaml';
import { SpecKitConfig, SpecTemplate, UserConfigProfile } from '../../src/types';

/**
 * Create a temporary directory for testing
 */
export async function createTempDir(): Promise<string> {
  const tempDir = path.join(os.tmpdir(), `my-spec-kit-test-${Date.now()}-${Math.random().toString(36).substring(2)}`);
  await fs.ensureDir(tempDir);
  return tempDir;
}

/**
 * Clean up temporary directory
 */
export async function cleanupTempDir(tempDir: string): Promise<void> {
  if (await fs.pathExists(tempDir)) {
    await fs.remove(tempDir);
  }
}

/**
 * Create a mock SpecKitConfig for testing
 */
export function createMockConfig(overrides: Partial<SpecKitConfig> = {}): SpecKitConfig {
  return {
    version: '1.0.0',
    name: 'Test Config',
    description: 'Test configuration for my-spec-kit',
    author: 'Test User',
    templates: [
      {
        id: 'test-template',
        name: 'Test Template',
        description: 'A test template',
        category: 'feature',
        templatePath: './templates/test.md',
        outputFormat: 'markdown',
        variables: [
          {
            name: 'title',
            type: 'string',
            description: 'Template title',
            required: true,
          },
          {
            name: 'description',
            type: 'string',
            description: 'Template description',
            required: false,
            defaultValue: 'Default description',
          },
        ],
      },
    ],
    agents: [
      {
        id: 'test-agent',
        name: 'Test Agent',
        type: 'github-copilot',
        settings: {},
        enabled: true,
      },
    ],
    workflows: [],
    settings: {
      outputDirectory: './output',
      autoSave: true,
      validation: {
        enabled: true,
        strict: false,
      },
      integrations: {
        git: true,
        github: true,
        vscode: true,
      },
    },
    ...overrides,
  };
}

/**
 * Create a mock SpecTemplate for testing
 */
export function createMockTemplate(overrides: Partial<SpecTemplate> = {}): SpecTemplate {
  return {
    id: 'mock-template',
    name: 'Mock Template',
    description: 'A mock template for testing',
    category: 'feature',
    templatePath: './templates/mock.md',
    outputFormat: 'markdown',
    variables: [
      {
        name: 'testVar',
        type: 'string',
        description: 'Test variable',
        required: true,
      },
    ],
    ...overrides,
  };
}

/**
 * Create a mock UserConfigProfile for testing
 */
export function createMockProfile(overrides: Partial<UserConfigProfile> = {}): UserConfigProfile {
  return {
    id: 'mock-profile-id',
    name: 'Mock Profile',
    description: 'A mock profile for testing',
    configPath: '/tmp/mock-profile.yaml',
    isDefault: false,
    lastModified: new Date(),
    ...overrides,
  };
}

/**
 * Write a configuration to a temporary file
 */
export async function writeConfigToFile(config: SpecKitConfig, filePath: string): Promise<void> {
  await fs.ensureDir(path.dirname(filePath));
  const configYaml = yaml.stringify(config);
  await fs.writeFile(filePath, configYaml, 'utf-8');
}

/**
 * Write template content to a file
 */
export async function writeTemplateToFile(content: string, filePath: string): Promise<void> {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * Mock child_process.spawn for testing command execution
 */
export function mockSpawn(
  exitCode = 0,
  stdout = '',
  stderr = '',
  error?: Error
) {
  const mockChild = {
    stdout: {
      on: jest.fn((event, callback) => {
        if (event === 'data' && stdout) {
          setTimeout(() => callback(Buffer.from(stdout)), 10);
        }
      }),
    },
    stderr: {
      on: jest.fn((event, callback) => {
        if (event === 'data' && stderr) {
          setTimeout(() => callback(Buffer.from(stderr)), 10);
        }
      }),
    },
    on: jest.fn((event, callback) => {
      if (event === 'close') {
        setTimeout(() => callback(exitCode), 20);
      } else if (event === 'error' && error) {
        setTimeout(() => callback(error), 5);
      }
    }),
  };

  return mockChild;
}

/**
 * Create a sample template content with variables
 */
export function createSampleTemplateContent(): string {
  return `# {{featureName}}

## Description
{{description}}

## Priority
Priority: {{priority}}

## Author
{{author}}
`;
}

/**
 * Create test variables for template processing
 */
export function createTestVariables(): Record<string, any> {
  return {
    featureName: 'Test Feature',
    description: 'This is a test feature description',
    priority: 'high',
    author: 'Test Author',
  };
}

/**
 * Assert that an error is a SpecKitWrapperError with expected properties
 */
export function assertSpecKitWrapperError(
  error: any,
  expectedCode: string,
  expectedMessageContains?: string
): void {
  expect(error).toBeInstanceOf(Error);
  expect(error.name).toBe('SpecKitWrapperError');
  expect(error.code).toBe(expectedCode);
  
  if (expectedMessageContains) {
    expect(error.message).toContain(expectedMessageContains);
  }
}

/**
 * Wait for a specified amount of time (for async testing)
 */
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}