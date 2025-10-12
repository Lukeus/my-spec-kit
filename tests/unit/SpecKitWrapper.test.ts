import * as fs from 'fs-extra';
import * as path from 'path';
import { spawn } from 'child_process';
import { SpecKitWrapper } from '../../src/lib/SpecKitWrapper';
import { ConfigManager } from '../../src/config/ConfigManager';
import { SpecKitWrapperError } from '../../src/types';
import {
  createTempDir,
  cleanupTempDir,
  createMockTemplate,
  writeConfigToFile,
  writeTemplateToFile,
  mockSpawn,
  createSampleTemplateContent,
  createTestVariables,
  assertSpecKitWrapperError
} from '../utils/testHelpers';
import { VALID_CONFIG, SAMPLE_FEATURE_TEMPLATE_CONTENT } from '../fixtures/configs';

// Mock child_process.spawn
jest.mock('child_process');
const mockSpawnFn = spawn as jest.MockedFunction<typeof spawn>;

describe('SpecKitWrapper', () => {
  let tempDir: string;
  let configPath: string;
  let configManager: ConfigManager;
  let specKitWrapper: SpecKitWrapper;

  beforeEach(async () => {
    tempDir = await createTempDir();
    configPath = path.join(tempDir, 'config.yaml');
    configManager = new ConfigManager(configPath);
    specKitWrapper = new SpecKitWrapper(configManager);
    
    // Reset all mocks
    jest.clearAllMocks();
  });

  afterEach(async () => {
    await cleanupTempDir(tempDir);
  });

  describe('constructor', () => {
    it('should create instance with config manager', () => {
      expect(specKitWrapper).toBeInstanceOf(SpecKitWrapper);
    });

    it('should use SPEC_KIT_PATH environment variable when set', () => {
      const originalPath = process.env.SPEC_KIT_PATH;
      process.env.SPEC_KIT_PATH = '/custom/spec-kit';

      const wrapper = new SpecKitWrapper(configManager);
      expect(wrapper).toBeInstanceOf(SpecKitWrapper);

      // Restore original
      if (originalPath) {
        process.env.SPEC_KIT_PATH = originalPath;
      } else {
        delete process.env.SPEC_KIT_PATH;
      }
    });

    it('should use default spec-kit command when SPEC_KIT_PATH not set', () => {
      const originalPath = process.env.SPEC_KIT_PATH;
      delete process.env.SPEC_KIT_PATH;

      const wrapper = new SpecKitWrapper(configManager);
      expect(wrapper).toBeInstanceOf(SpecKitWrapper);

      // Restore original
      if (originalPath) {
        process.env.SPEC_KIT_PATH = originalPath;
      }
    });
  });

  describe('initialize', () => {
    it('should initialize successfully when spec-kit is available', async () => {
      const mockChild = mockSpawn(0, 'spec-kit version 1.0.0');
      mockSpawnFn.mockReturnValue(mockChild as any);

      await expect(specKitWrapper.initialize()).resolves.toBeUndefined();

      expect(mockSpawnFn).toHaveBeenCalledWith('specify', ['--version'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });
    });

    it('should throw error when spec-kit is not available', async () => {
      const mockChild = mockSpawn(1, '', 'Command not found');
      mockSpawnFn.mockReturnValue(mockChild as any);

      await expect(specKitWrapper.initialize()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should throw error when spawn fails', async () => {
      const mockChild = mockSpawn(0, '', '', new Error('Spawn failed'));
      mockSpawnFn.mockReturnValue(mockChild as any);

      await expect(specKitWrapper.initialize()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should handle initialization error with proper context', async () => {
      const mockChild = mockSpawn(127, '', 'command not found: specify');
      mockSpawnFn.mockReturnValue(mockChild as any);

      try {
        await specKitWrapper.initialize();
      } catch (error) {
        assertSpecKitWrapperError(error, 'INIT_ERROR', 'Failed to initialize spec-kit wrapper');
      }
    });
  });

  describe('generateSpec', () => {
    beforeEach(async () => {
      // Mock successful initialization
      const mockChild = mockSpawn(0, 'spec-kit version 1.0.0');
      mockSpawnFn.mockReturnValue(mockChild as any);

      // Set up config
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
    });

    it('should generate spec successfully with valid template and variables', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: {
          featureName: 'Test Feature',
          description: 'A test feature description',
          priority: 'high',
        },
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('Test Feature');
      expect(result.content).toContain('A test feature description');
      expect(result.content).toContain('high');
      expect(result.outputPath).toBeDefined();
      expect(result.errors).toHaveLength(0);

      // Verify output file was created
      expect(await fs.pathExists(result.outputPath!)).toBe(true);
    });

    it('should auto-initialize if not already initialized', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      // First call should initialize
      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(mockSpawnFn).toHaveBeenCalledWith('specify', ['--version'], {
        stdio: ['pipe', 'pipe', 'pipe']
      });
    });

    it('should throw error when no configuration is available', async () => {
      const emptyConfigManager = new ConfigManager(path.join(tempDir, 'empty.yaml'));
      const emptyWrapper = new SpecKitWrapper(emptyConfigManager);

      const options = {
        templateId: 'non-existent',
        variables: {},
      };

      const result = await emptyWrapper.generateSpec(options);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('No configuration found');
    });

    it('should return error when template not found', async () => {
      const options = {
        templateId: 'non-existent-template',
        variables: {},
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(false);
      expect(result.errors).toContain("Template 'non-existent-template' not found");
    });

    it('should return error when required variables are missing', async () => {
      const options = {
        templateId: 'feature-spec',
        variables: {
          // Missing required 'featureName' and 'description'
          priority: 'low',
        },
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(false);
      expect(result.errors?.[0]).toContain('Missing required variables');
      expect(result.errors?.[0]).toContain('featureName');
      expect(result.errors?.[0]).toContain('description');
    });

    it('should use custom output path when provided', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const customOutputPath = path.join(tempDir, 'custom-output.md');

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
        outputPath: customOutputPath,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.outputPath).toBe(customOutputPath);
      expect(await fs.pathExists(customOutputPath)).toBe(true);
    });

    it('should generate output path when none provided', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.outputPath).toMatch(/Feature-Specification.*\.md$/);
      expect(await fs.pathExists(result.outputPath!)).toBe(true);
    });

    it('should handle template file not found error', async () => {
      // Template path points to non-existent file - need required variables to get past validation
      const options = {
        templateId: 'feature-spec',
        variables: {
          featureName: 'Test',
          description: 'Test description',
          priority: 'high'
        },
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(false);
      expect(result.errors?.[0]).toContain('Template file not found');
    });

    it('should resolve relative template paths based on config location', async () => {
      const templateDir = path.join(tempDir, 'profiles', 'templates');
      const templatePath = path.join(templateDir, 'feature-spec.md');
      await fs.ensureDir(templateDir);
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const configWithRelative = {
        ...VALID_CONFIG,
        templates: VALID_CONFIG.templates.map((template) =>
          template.id === 'feature-spec'
            ? {
                ...template,
                templatePath: `./profiles/templates/${path.basename(templatePath)}`,
              }
            : template
        ),
      };

      await writeConfigToFile(configWithRelative, configPath);
      await configManager.loadConfig();

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const originalCwd = process.cwd();
      const tempWorkingDir = await createTempDir();
      process.chdir(tempWorkingDir);

      try {
        const result = await specKitWrapper.generateSpec(options);
        expect(result.success).toBe(true);
      } finally {
        process.chdir(originalCwd);
        await cleanupTempDir(tempWorkingDir);
      }
    });

    it('should respect absolute template paths without modification', async () => {
      const absoluteTemplatePath = path.join(tempDir, 'absolute-template.md');
      await writeTemplateToFile(createSampleTemplateContent(), absoluteTemplatePath);

      const configWithAbsolute = {
        ...VALID_CONFIG,
        templates: VALID_CONFIG.templates.map((template) =>
          template.id === 'feature-spec'
            ? {
                ...template,
                templatePath: absoluteTemplatePath,
              }
            : template
        ),
      };

      await writeConfigToFile(configWithAbsolute, configPath);
      await configManager.loadConfig();

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
    });

    it('should clean up temporary files after processing', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      await specKitWrapper.generateSpec(options);

      // Temporary variables file should be cleaned up
      const tempVarsFile = path.join(process.cwd(), '.my-spec-kit-vars.yaml');
      expect(await fs.pathExists(tempVarsFile)).toBe(false);
    });

    it('should process template variables correctly', async () => {
      const templateContent = '# {{title}}\n\n{{description}}\n\nPriority: {{priority}}';
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(templateContent, templatePath);

      const variables = {
        featureName: 'My Test Feature',
        description: 'This is a comprehensive test',
        priority: 'critical',
        title: 'My Test Feature',
      };

      const options = {
        templateId: 'feature-spec',
        variables,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toBe('# My Test Feature\n\nThis is a comprehensive test\n\nPriority: critical');
    });

    it('should handle template processing with complex variable patterns', async () => {
      const templateContent = `
# {{  title  }}
Description: {{ description }}
{{missingVar}}
{{ priority  }} level
`;
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(templateContent, templatePath);

      const variables = {
        featureName: 'Complex Test',
        description: 'Testing variable patterns',
        priority: 'high',
        title: 'Complex Test',
      };

      const options = {
        templateId: 'feature-spec',
        variables,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toContain('# Complex Test');
      expect(result.content).toContain('Description: Testing variable patterns');
      expect(result.content).toContain('high level');
      expect(result.content).toContain('{{missingVar}}'); // Should remain unchanged
    });
  });

  describe('listTemplates', () => {
    it('should return empty array when no config loaded', async () => {
      const templates = await specKitWrapper.listTemplates();
      expect(templates).toEqual([]);
    });

    it('should return all templates from loaded config', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const templates = await specKitWrapper.listTemplates();

      expect(templates).toHaveLength(VALID_CONFIG.templates.length);
      expect(templates[0].id).toBe('feature-spec');
      expect(templates[1].id).toBe('api-spec');
    });
  });

  describe('addTemplate', () => {
    beforeEach(async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
    });

    it('should add new template successfully', async () => {
      const newTemplate = createMockTemplate({
        id: 'new-template',
        name: 'New Template',
        category: 'custom',
      });

      await specKitWrapper.addTemplate(newTemplate);

      const templates = await specKitWrapper.listTemplates();
      expect(templates).toHaveLength(VALID_CONFIG.templates.length + 1);
      expect(templates.find(t => t.id === 'new-template')).toBeDefined();
    });

    it('should throw error when template ID already exists', async () => {
      const duplicateTemplate = createMockTemplate({
        id: 'feature-spec', // Already exists in VALID_CONFIG
      });

      await expect(specKitWrapper.addTemplate(duplicateTemplate)).rejects.toThrow(SpecKitWrapperError);
    });

    it('should throw error when no configuration available', async () => {
      const emptyWrapper = new SpecKitWrapper(new ConfigManager());
      const template = createMockTemplate();

      await expect(emptyWrapper.addTemplate(template)).rejects.toThrow(SpecKitWrapperError);
    });

    it('should persist template addition to config file', async () => {
      const newTemplate = createMockTemplate({
        id: 'persistent-template',
        name: 'Persistent Template',
      });

      await specKitWrapper.addTemplate(newTemplate);

      // Create new manager to verify persistence
      const newManager = new ConfigManager(configPath);
      await newManager.loadConfig();
      const newWrapper = new SpecKitWrapper(newManager);

      const templates = await newWrapper.listTemplates();
      expect(templates.find(t => t.id === 'persistent-template')).toBeDefined();
    });
  });

  describe('removeTemplate', () => {
    beforeEach(async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
    });

    it('should remove existing template successfully', async () => {
      await specKitWrapper.removeTemplate('feature-spec');

      const templates = await specKitWrapper.listTemplates();
      expect(templates).toHaveLength(VALID_CONFIG.templates.length - 1);
      expect(templates.find(t => t.id === 'feature-spec')).toBeUndefined();
    });

    it('should throw error when template not found', async () => {
      await expect(specKitWrapper.removeTemplate('non-existent')).rejects.toThrow(SpecKitWrapperError);
    });

    it('should throw error when no configuration available', async () => {
      const emptyWrapper = new SpecKitWrapper(new ConfigManager());

      await expect(emptyWrapper.removeTemplate('any-template')).rejects.toThrow(SpecKitWrapperError);
    });

    it('should persist template removal to config file', async () => {
      await specKitWrapper.removeTemplate('api-spec');

      // Create new manager to verify persistence
      const newManager = new ConfigManager(configPath);
      await newManager.loadConfig();
      const newWrapper = new SpecKitWrapper(newManager);

      const templates = await newWrapper.listTemplates();
      expect(templates.find(t => t.id === 'api-spec')).toBeUndefined();
    });
  });

  describe('reloadConfig', () => {
    it('should reload configuration from disk', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      // Modify config externally
      const modifiedConfig = {
        ...VALID_CONFIG,
        name: 'Externally Modified Config',
      };
      await writeConfigToFile(modifiedConfig, configPath);

      await specKitWrapper.reloadConfig();

      const config = configManager.getConfig();
      expect(config?.name).toBe('Externally Modified Config');
    });
  });

  describe('error handling', () => {
    it('should handle errors with proper error types and codes', async () => {
      try {
        await specKitWrapper.removeTemplate('non-existent');
      } catch (error) {
        assertSpecKitWrapperError(error, 'CONFIG_ERROR', 'No configuration found');
        expect((error as SpecKitWrapperError).remediation).toContain('my-spec-kit init');
      }
    });

    it('should handle file system errors gracefully', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      // Create template with invalid path
      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
        outputPath: '/invalid/path/output.md', // Invalid path
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(false);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle spawn errors in initialization', async () => {
      const mockError = new Error('Process spawn error');
      const mockChild = mockSpawn(0, '', '', mockError);
      mockSpawnFn.mockReturnValue(mockChild as any);

      try {
        await specKitWrapper.initialize();
      } catch (error) {
        assertSpecKitWrapperError(error, 'INIT_ERROR');
        expect((error as SpecKitWrapperError).remediation).toContain('SPEC_KIT_PATH');
      }
    });

    it('should include remediation when template files are missing', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      try {
        await (specKitWrapper as any).loadTemplate('./missing-template.md');
      } catch (error) {
        assertSpecKitWrapperError(error, 'TEMPLATE_FILE_NOT_FOUND');
        expect((error as SpecKitWrapperError).remediation).toContain('Ensure the template file exists');
        const expectedResolvedPath = path.resolve(path.dirname(configPath), 'missing-template.md');
        expect((error as SpecKitWrapperError).context?.resolvedPath).toBe(expectedResolvedPath);
      }
    });
  });

  describe('template variable substitution', () => {
    beforeEach(async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
      
      // Ensure mock is properly set for this describe block
      const mockChild = mockSpawn(0, 'spec-kit version 1.0.0');
      mockSpawnFn.mockReturnValue(mockChild as any);
    });

    it('should handle nested objects in variables', async () => {
      const templateContent = '{{user.name}} - {{user.email}}';
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(templateContent, templatePath);

      const variables = {
        featureName: 'Nested Variable Test',
        description: 'Nested variable substitution',
        priority: 'high',
        'user.name': 'John Doe',
        'user.email': 'john@example.com',
      };

      const options = {
        templateId: 'feature-spec',
        variables,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toBe('John Doe - john@example.com');
    });

    it('should handle special characters in variable values', async () => {
      const templateContent = 'Content: {{content}}';
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(templateContent, templatePath);

      const variables = {
        featureName: 'Special Character Test',
        description: 'Includes special characters',
        priority: 'medium',
        content: 'Special chars: $@#%^&*()[]{}',
      };

      const options = {
        templateId: 'feature-spec',
        variables,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toBe('Content: Special chars: $@#%^&*()[]{}');
    });

    it('should convert non-string values to strings', async () => {
      const templateContent = 'Number: {{count}}, Boolean: {{active}}, Array: {{items}}';
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(templateContent, templatePath);

      const variables = {
        featureName: 'Type Conversion Test',
        description: 'Converts non-string values',
        priority: 'low',
        count: 42,
        active: true,
        items: ['a', 'b', 'c'],
      };

      const options = {
        templateId: 'feature-spec',
        variables,
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.success).toBe(true);
      expect(result.content).toBe('Number: 42, Boolean: true, Array: a,b,c');
    });
  });

  describe('output path generation', () => {
    beforeEach(async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
      
      // Ensure mock is properly set for this describe block
      const mockChild = mockSpawn(0, 'spec-kit version 1.0.0');
      mockSpawnFn.mockReturnValue(mockChild as any);
    });

    it('should generate path based on template name and format', async () => {
      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.outputPath).toMatch(/Feature-Specification.*\.md$/);
    });

    it('should respect output directory from config', async () => {
      const customConfig = {
        ...VALID_CONFIG,
        settings: {
          ...VALID_CONFIG.settings,
          outputDirectory: './custom-specs',
        },
      };

      await writeConfigToFile(customConfig, configPath);
      await configManager.loadConfig();

      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.outputPath).toContain('custom-specs');
    });

    it('should use correct file extension based on output format', async () => {
      const yamlTemplate = {
        ...VALID_CONFIG.templates[0],
        outputFormat: 'yaml' as const,
      };

      const yamlConfig = {
        ...VALID_CONFIG,
        templates: [yamlTemplate],
      };

      await writeConfigToFile(yamlConfig, configPath);
      await configManager.loadConfig();

      const templatePath = path.join(tempDir, 'templates', 'feature-spec.md');
      await writeTemplateToFile(createSampleTemplateContent(), templatePath);

      const options = {
        templateId: 'feature-spec',
        variables: createTestVariables(),
      };

      const result = await specKitWrapper.generateSpec(options);

      expect(result.outputPath).toMatch(/\.yaml$/);
    });
  });

  describe('runDiagnostics', () => {
    beforeEach(async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();
    });

    it('should report passing checks when configuration and templates are aligned', async () => {
      const templateDir = path.join(tempDir, 'templates');
      await fs.ensureDir(templateDir);
      await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, path.join(templateDir, 'feature-spec.md'));
      await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, path.join(templateDir, 'api-spec.md'));
      await fs.ensureDir(path.join(tempDir, 'specs'));

      const checks = await specKitWrapper.runDiagnostics();
      const byId = Object.fromEntries(checks.map((check) => [check.id, check]));

      expect(byId['config-present']).toBeDefined();
      expect(byId['config-present'].status).toBe('pass');
      expect(byId['output-directory']?.status).toBe('pass');
      expect(byId['template:feature-spec']?.status).toBe('pass');
      expect(byId['template:api-spec']?.status).toBe('pass');
    });

    it('should warn and fail when output directory or templates are missing', async () => {
      const templateDir = path.join(tempDir, 'templates');
      await fs.ensureDir(templateDir);
      await writeTemplateToFile(SAMPLE_FEATURE_TEMPLATE_CONTENT, path.join(templateDir, 'feature-spec.md'));

      const checks = await specKitWrapper.runDiagnostics();
      const missingTemplate = checks.find((check) => check.id === 'template:api-spec');
      const outputDirCheck = checks.find((check) => check.id === 'output-directory');

      expect(outputDirCheck?.status).toBe('warn');
      expect(outputDirCheck?.remediation).toContain('project extend');
      expect(missingTemplate?.status).toBe('fail');
      expect(missingTemplate?.remediation).toContain('Ensure the templatePath');
    });

    it('should fail gracefully when configuration cannot be loaded', async () => {
      await fs.writeFile(configPath, 'invalid: : yaml');

      const freshManager = new ConfigManager(configPath);
      const freshWrapper = new SpecKitWrapper(freshManager);

      const checks = await freshWrapper.runDiagnostics();

      expect(checks).toHaveLength(1);
      expect(checks[0].id).toBe('config-load');
      expect(checks[0].status).toBe('fail');
      expect(checks[0].remediation).toContain('my-spec-kit init');
    });
  });
});