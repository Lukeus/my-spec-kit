import * as fs from 'fs-extra';
import * as path from 'path';
import { spawn } from 'child_process';
import { MySpecKit } from '../../src/index';
import {
  createTempDir,
  cleanupTempDir,
  writeConfigToFile,
  writeTemplateToFile,
  createSampleTemplateContent,
} from '../utils/testHelpers';
import { VALID_CONFIG, SAMPLE_FEATURE_TEMPLATE_CONTENT } from '../fixtures/configs';

// Mock external dependencies
jest.mock('child_process');
jest.mock('inquirer');

const mockSpawn = spawn as jest.MockedFunction<typeof spawn>;
const mockInquirer = require('inquirer');

describe('CLI Integration Tests', () => {
  let tempDir: string;
  let configPath: string;
  let mockConsoleLog: jest.SpyInstance;

  beforeEach(async () => {
    tempDir = await createTempDir();
    configPath = path.join(tempDir, 'config.yaml');

    // Mock console methods
    mockConsoleLog = jest.spyOn(console, 'log').mockImplementation(() => {});

    // Reset all mocks
    jest.clearAllMocks();

    // Mock successful spec-kit initialization
    const mockChild = {
      stdout: { on: jest.fn((event, cb) => event === 'data' && cb(Buffer.from('version 1.0.0'))) },
      stderr: { on: jest.fn() },
      on: jest.fn((event, cb) => event === 'close' && setTimeout(() => cb(0), 10)),
    };
    mockSpawn.mockReturnValue(mockChild as any);
  });

  afterEach(async () => {
    await cleanupTempDir(tempDir);
    jest.restoreAllMocks();
  });

  describe('CLI Command Loading', () => {
    it('should load CLI module without errors', () => {
      expect(() => {
        require('../../src/cli/cli');
      }).not.toThrow();
    });
  });

  describe('MySpecKit Class Integration', () => {
    let specKit: MySpecKit;

    beforeEach(() => {
      specKit = new MySpecKit(configPath);
    });

    describe('initialize', () => {
      it('should initialize with default configuration', async () => {
        await specKit.initialize();

        const config = specKit.getConfig();
        expect(config).not.toBeNull();
        expect(config?.name).toBe('My Spec Kit');
        expect(config?.version).toBe('1.0.0');
      });

      it('should initialize with custom configuration', async () => {
        const customConfig = {
          name: 'Custom Test Kit',
          description: 'A custom test configuration',
        };

        await specKit.initialize(customConfig);

        const config = specKit.getConfig();
        expect(config?.name).toBe('Custom Test Kit');
        expect(config?.description).toBe('A custom test configuration');
      });

      it('should handle initialization errors gracefully', async () => {
        // Mock failed spec-kit initialization
        const mockFailedChild = {
          stdout: { on: jest.fn() },
          stderr: { on: jest.fn((event, cb) => event === 'data' && cb(Buffer.from('command not found'))) },
          on: jest.fn((event, cb) => event === 'close' && setTimeout(() => cb(1), 10)),
        };
        mockSpawn.mockReturnValue(mockFailedChild as any);

        await expect(specKit.initialize()).rejects.toThrow();
      });
    });

    describe('generateSpec', () => {
      beforeEach(async () => {
        await writeConfigToFile(VALID_CONFIG, configPath);
        await specKit.initialize();
      });

      it('should generate spec with valid template and variables', async () => {
        const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
        await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, templatePath);

        const variables = {
          featureName: 'Integration Test Feature',
          description: 'A feature created during integration testing',
          priority: 'high',
        };

        const result = await specKit.generateSpec('feature-spec', variables);

        expect(result.success).toBe(true);
        expect(result.content).toContain('Integration Test Feature');
        expect(result.outputPath).toBeDefined();
        expect(await fs.pathExists(result.outputPath!)).toBe(true);
      });

      it('should handle template not found error', async () => {
        const result = await specKit.generateSpec('non-existent', {});

        expect(result.success).toBe(false);
        expect(result.errors).toContain("Template 'non-existent' not found");
      });

      it('should use custom output path when provided', async () => {
        const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
        await writeTemplateToFile(createSampleTemplateContent(), templatePath);

        const customOutput = path.join(tempDir, 'custom-spec.md');
        const variables = {
          title: 'Custom Output Test',
          description: 'Testing custom output path',
          priority: 'medium',
          author: 'Test User',
        };

        const result = await specKit.generateSpec('feature-spec', variables, customOutput);

        expect(result.success).toBe(true);
        expect(result.outputPath).toBe(customOutput);
        expect(await fs.pathExists(customOutput)).toBe(true);
      });
    });

    describe('template management', () => {
      beforeEach(async () => {
        await writeConfigToFile(VALID_CONFIG, configPath);
        await specKit.initialize();
      });

      it('should list templates from configuration', async () => {
        const templates = await specKit.listTemplates();

        expect(templates).toHaveLength(VALID_CONFIG.templates.length);
        expect(templates.find(t => t.id === 'feature-spec')).toBeDefined();
        expect(templates.find(t => t.id === 'api-spec')).toBeDefined();
      });

      it('should add new template successfully', async () => {
        const newTemplate = {
          id: 'integration-template',
          name: 'Integration Template',
          description: 'Template added during integration test',
          category: 'custom' as const,
          templatePath: './templates/integration.md',
          outputFormat: 'markdown' as const,
          variables: [
            {
              name: 'testVar',
              type: 'string' as const,
              description: 'A test variable',
              required: true,
            },
          ],
        };

        await specKit.addTemplate(newTemplate);

        const templates = await specKit.listTemplates();
        expect(templates.find(t => t.id === 'integration-template')).toBeDefined();
      });
    });

    describe('configuration management', () => {
      it('should get current configuration', async () => {
        await specKit.initialize({ name: 'Config Test' });

        const config = specKit.getConfig();

        expect(config).not.toBeNull();
        expect(config?.name).toBe('Config Test');
      });

      it('should update configuration', async () => {
        await specKit.initialize();

        const updates = {
          name: 'Updated Config',
          description: 'Updated description',
        };

        await specKit.updateConfig(updates);

        const config = specKit.getConfig();
        expect(config?.name).toBe('Updated Config');
        expect(config?.description).toBe('Updated description');
      });
    });

    describe('profile management', () => {
      it('should create new profile', async () => {
        const profile = await specKit.createProfile('Integration Profile', 'Test profile');

        expect(profile.name).toBe('Integration Profile');
        expect(profile.description).toBe('Test profile');
        expect(profile.id).toBeDefined();
        expect(await fs.pathExists(profile.configPath)).toBe(true);
      });

      it('should list all profiles', async () => {
        await specKit.createProfile('Profile 1');
        await specKit.createProfile('Profile 2');

        const profiles = await specKit.listProfiles();

        expect(profiles).toHaveLength(2);
        expect(profiles.find(p => p.name === 'Profile 1')).toBeDefined();
        expect(profiles.find(p => p.name === 'Profile 2')).toBeDefined();
      });

      it('should switch between profiles', async () => {
        const profile1 = await specKit.createProfile('Profile 1');
        await specKit.createProfile('Profile 2');

        await specKit.switchProfile(profile1.id);

        // After switching, the config should reflect the profile
        const config = specKit.getConfig();
        expect(config?.name).toBe('Profile 1');
      });
    });
  });

  describe('CLI Command Simulation', () => {
    let originalArgv: string[];

    beforeEach(() => {
      originalArgv = process.argv;
    });

    afterEach(() => {
      process.argv = originalArgv;
    });

    describe('init command simulation', () => {
      it('should handle init command with options', async () => {
        const specKit = new MySpecKit(configPath);

        // Simulate init command behavior
        await specKit.initialize({
          name: 'CLI Test Kit',
          description: 'Created via CLI simulation',
        });

        expect(mockConsoleLog).not.toHaveBeenCalledWith(
          expect.stringContaining('❌')
        );

        const config = specKit.getConfig();
        expect(config?.name).toBe('CLI Test Kit');
        expect(config?.description).toBe('Created via CLI simulation');
      });

      it('should handle init command with interactive prompts', async () => {
        // Mock inquirer prompts
        mockInquirer.prompt
          .mockResolvedValueOnce({ name: 'Interactive Kit' })
          .mockResolvedValueOnce({ description: 'Interactive description' });

        const specKit = new MySpecKit(configPath);

        // Simulate init command without options (would trigger prompts)
        await specKit.initialize({
          name: 'Interactive Kit',
          description: 'Interactive description',
        });

        const config = specKit.getConfig();
        expect(config?.name).toBe('Interactive Kit');
      });

      it('should handle init command errors', async () => {
        // Mock failed initialization
        const mockFailedChild = {
          stdout: { on: jest.fn() },
          stderr: { on: jest.fn((event, cb) => event === 'data' && cb(Buffer.from('initialization failed'))) },
          on: jest.fn((event, cb) => event === 'close' && setTimeout(() => cb(1), 10)),
        };
        mockSpawn.mockReturnValue(mockFailedChild as any);

        const specKit = new MySpecKit(configPath);

        await expect(specKit.initialize()).rejects.toThrow();
      });
    });

    describe('generate command simulation', () => {
      let specKit: MySpecKit;

      beforeEach(async () => {
        specKit = new MySpecKit(configPath);
        await writeConfigToFile(VALID_CONFIG, configPath);
        await specKit.initialize();
      });

      it('should handle generate command with valid template', async () => {
        const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
        await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, templatePath);

        const variables = {
          featureName: 'CLI Generated Feature',
          description: 'Feature generated via CLI',
          priority: 'medium',
        };

        const result = await specKit.generateSpec('feature-spec', variables);

        expect(result.success).toBe(true);
        expect(result.content).toContain('CLI Generated Feature');
      });

      it('should handle generate command with non-existent template', async () => {
        const result = await specKit.generateSpec('non-existent', {});

        expect(result.success).toBe(false);
        expect(result.errors).toContain("Template 'non-existent' not found");
      });

      it('should handle generate command with interactive variables', async () => {
        // Mock inquirer prompts for template variables
        mockInquirer.prompt.mockResolvedValue({
          featureName: 'Interactive Feature',
          description: 'Feature with interactive input',
          priority: 'high',
        });

        const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
        await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, templatePath);

        // Simulate interactive mode
        const variables = {
          featureName: 'Interactive Feature',
          description: 'Feature with interactive input',
          priority: 'high',
        };

        const result = await specKit.generateSpec('feature-spec', variables);

        expect(result.success).toBe(true);
        expect(result.content).toContain('Interactive Feature');
      });

      it('should handle generate command with output path option', async () => {
        const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
        await writeTemplateToFile(createSampleTemplateContent(), templatePath);

        const customOutput = path.join(tempDir, 'cli-output.md');
        const variables = {
          title: 'CLI Output Test',
          description: 'Testing CLI output option',
          priority: 'low',
          author: 'CLI User',
        };

        const result = await specKit.generateSpec('feature-spec', variables, customOutput);

        expect(result.success).toBe(true);
        expect(result.outputPath).toBe(customOutput);
        expect(await fs.pathExists(customOutput)).toBe(true);
      });
    });

    describe('config command simulation', () => {
      it('should handle config command with existing configuration', async () => {
        const specKit = new MySpecKit(configPath);
        await writeConfigToFile(VALID_CONFIG, configPath);
        await specKit.initialize();

        const config = specKit.getConfig();

        expect(config).not.toBeNull();
        expect(config?.name).toBe(VALID_CONFIG.name);
        expect(config?.templates).toHaveLength(VALID_CONFIG.templates.length);
        expect(config?.agents).toHaveLength(VALID_CONFIG.agents.length);
      });

      it('should handle config command with no configuration', async () => {
        const specKit = new MySpecKit(path.join(tempDir, 'non-existent.yaml'));

        const config = specKit.getConfig();

        expect(config).toBeNull();
      });
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle file system errors gracefully', async () => {
      // Create a directory where config file should be
      await fs.ensureDir(configPath);

      const specKit = new MySpecKit(configPath);

      await expect(specKit.initialize()).rejects.toThrow();
    });

    it('should handle spec-kit command not found', async () => {
      // Mock command not found error
      const mockErrorChild = {
        stdout: { on: jest.fn() },
        stderr: { on: jest.fn((event, cb) => event === 'data' && cb(Buffer.from('command not found: specify'))) },
        on: jest.fn((event, cb) => {
          if (event === 'error') {
            setTimeout(() => cb(new Error('spawn specify ENOENT')), 5);
          }
        }),
      };
      mockSpawn.mockReturnValue(mockErrorChild as any);

      const specKit = new MySpecKit(configPath);

      await expect(specKit.initialize()).rejects.toThrow();
    });

    it('should handle invalid template paths', async () => {
      const specKit = new MySpecKit(configPath);
      await writeConfigToFile(VALID_CONFIG, configPath);
      await specKit.initialize();

      const variables = {
        featureName: 'Test',
        description: 'Test',
        priority: 'high',
      };

      // Template file doesn't exist at the specified path
      const result = await specKit.generateSpec('feature-spec', variables);

      expect(result.success).toBe(false);
      expect(result.errors?.[0]).toContain('Template file not found');
    });

    it('should handle missing required variables', async () => {
      const specKit = new MySpecKit(configPath);
      await writeConfigToFile(VALID_CONFIG, configPath);
      await specKit.initialize();

      const incompleteVariables = {
        // Missing required 'featureName' and 'description'
        priority: 'low',
      };

      const result = await specKit.generateSpec('feature-spec', incompleteVariables);

      expect(result.success).toBe(false);
      expect(result.errors?.[0]).toContain('Missing required variables');
    });
  });

  describe('End-to-End Workflow', () => {
    it('should support complete spec generation workflow', async () => {
      const specKit = new MySpecKit(configPath);

      // Step 1: Initialize
      await specKit.initialize({
        name: 'E2E Test Kit',
        description: 'End-to-end testing configuration',
      });

      // Step 2: Create template file
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, templatePath);

      // Step 3: Generate spec
      const variables = {
        featureName: 'E2E Feature',
        description: 'A feature created in end-to-end test',
        priority: 'critical',
      };

      const result = await specKit.generateSpec('feature-spec', variables);

      // Verify results
      expect(result.success).toBe(true);
      expect(result.content).toContain('E2E Feature');
      expect(result.content).toContain('A feature created in end-to-end test');
      expect(result.content).toContain('critical');
      expect(await fs.pathExists(result.outputPath!)).toBe(true);

      // Step 4: Verify configuration persists
      const newSpecKit = new MySpecKit(configPath);
      await newSpecKit.initialize();
      const config = newSpecKit.getConfig();

      expect(config?.name).toBe('E2E Test Kit');
      expect(config?.description).toBe('End-to-end testing configuration');
    });

    it('should support profile-based workflow', async () => {
      const specKit = new MySpecKit(configPath);

      // Step 1: Create multiple profiles
      const profile1 = await specKit.createProfile('Development Profile', 'For development work');
      const profile2 = await specKit.createProfile('Production Profile', 'For production specs');

      // Step 2: Switch to development profile
      await specKit.switchProfile(profile1.id);

      // Step 3: Initialize with development settings
      await specKit.initialize({
        name: 'Dev Kit',
        settings: {
          outputDirectory: './dev-specs',
          autoSave: true,
          validation: { enabled: true, strict: false },
          integrations: { git: true, github: true, vscode: true },
        },
      });

      // Step 4: Create template and generate spec
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const variables = {
        title: 'Profile Test Feature',
        description: 'Testing profile-based workflow',
        priority: 'medium',
        author: 'Profile Tester',
      };

      const result = await specKit.generateSpec('feature-spec', variables);

      // Verify profile-specific results
      expect(result.success).toBe(true);
      expect(result.outputPath).toContain('dev-specs');

      // Step 5: Switch to production profile
      await specKit.switchProfile(profile2.id);
      const currentConfig = specKit.getConfig();

      // Should have different config after switching
      expect(currentConfig?.name).toBe('Production Profile');
    });
  });

  describe('Performance and Concurrency', () => {
    it('should handle multiple concurrent spec generations', async () => {
      const specKit = new MySpecKit(configPath);
      await writeConfigToFile(VALID_CONFIG, configPath);
      await specKit.initialize();

      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      // Generate multiple specs concurrently
      const promises = Array.from({ length: 5 }, (_, i) => {
        const variables = {
          title: `Concurrent Feature ${i + 1}`,
          description: `Feature generated concurrently #${i + 1}`,
          priority: 'normal',
          author: 'Concurrent Tester',
        };

        return specKit.generateSpec('feature-spec', variables);
      });

      const results = await Promise.all(promises);

      // All should succeed
      results.forEach((result, index) => {
        expect(result.success).toBe(true);
        expect(result.content).toContain(`Concurrent Feature ${index + 1}`);
      });

      // All should have unique output files
      const outputPaths = results.map(r => r.outputPath);
      const uniquePaths = new Set(outputPaths);
      expect(uniquePaths.size).toBe(5);
    });

    it('should handle configuration updates during operations', async () => {
      const specKit = new MySpecKit(configPath);
      await specKit.initialize({ name: 'Original Config' });

      // Start a configuration update
      const updatePromise = specKit.updateConfig({
        name: 'Updated Config',
        description: 'Updated during operation',
      });

      // Simultaneously try to get config
      const configPromise = Promise.resolve(specKit.getConfig());

      const [, config] = await Promise.all([updatePromise, configPromise]);

      // Should handle concurrent access gracefully
      expect(config).not.toBeNull();

      const finalConfig = specKit.getConfig();
      expect(finalConfig?.name).toBe('Updated Config');
    });
  });
});