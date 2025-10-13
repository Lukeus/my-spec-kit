import { PromptEngine } from '../../src/lib/PromptEngine';
import {
  AIPromptTemplate,
  SpecKitWrapperError,
  ProjectContext,
} from '../../src/types';

// Mock fs-extra - define inline to avoid hoisting issues
jest.mock('fs-extra', () => ({
  readdir: jest.fn(),
  stat: jest.fn(),
  readFile: jest.fn(),
  writeFile: jest.fn(),
  ensureDir: jest.fn(),
}));

// Get mock instance for use in tests
const mockFs = require('fs-extra');

describe('PromptEngine', () => {
  let engine: PromptEngine;
  let mockTemplate: AIPromptTemplate;

  beforeEach(() => {
    engine = new PromptEngine();
    
    mockTemplate = {
      id: 'test-template',
      name: 'Test Template',
      description: 'A test template',
      category: 'generation',
      template: 'Generate {{ITEM_NAME}} with {{ITEM_TYPE}}',
      variables: [
        {
          name: 'ITEM_NAME',
          type: 'string' as const,
          required: true,
          description: 'Name of the item',
        },
        {
          name: 'ITEM_TYPE',
          type: 'string' as const,
          required: false,
          description: 'Type of the item',
          defaultValue: 'specification',
        },
      ],
    };

    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with empty template paths', () => {
      expect(engine.getTemplateCount()).toBe(0);
    });

    it('should initialize with provided template paths', () => {
      const paths = ['/path/to/templates'];
      const engineWithPaths = new PromptEngine(paths);
      
      expect(engineWithPaths.getTemplateCount()).toBe(0);
    });
  });

  describe('template management', () => {
    it('should add template programmatically', () => {
      engine.addTemplate(mockTemplate);

      expect(engine.getTemplateCount()).toBe(1);
      expect(engine.hasTemplate('test-template')).toBe(true);
      expect(engine.getTemplateIds()).toContain('test-template');
    });

    it('should get template by ID', () => {
      engine.addTemplate(mockTemplate);

      const retrieved = engine.getTemplate('test-template');
      
      expect(retrieved).toEqual(mockTemplate);
    });

    it('should throw error when template not found', () => {
      expect(() => engine.getTemplate('non-existent')).toThrow(SpecKitWrapperError);
      expect(() => engine.getTemplate('non-existent')).toThrow('Template not found: non-existent');
    });

    it('should remove template', () => {
      engine.addTemplate(mockTemplate);
      
      expect(engine.hasTemplate('test-template')).toBe(true);
      
      const removed = engine.removeTemplate('test-template');
      
      expect(removed).toBe(true);
      expect(engine.hasTemplate('test-template')).toBe(false);
    });

    it('should return false when removing non-existent template', () => {
      const removed = engine.removeTemplate('non-existent');
      
      expect(removed).toBe(false);
    });

    it('should get all templates', () => {
      const template2 = { ...mockTemplate, id: 'template-2', name: 'Template 2' };
      
      engine.addTemplate(mockTemplate);
      engine.addTemplate(template2);

      const templates = engine.getTemplates();
      
      expect(templates).toHaveLength(2);
      expect(templates).toContainEqual(mockTemplate);
      expect(templates).toContainEqual(template2);
    });

    it('should get templates by category', () => {
      const enhancementTemplate = {
        ...mockTemplate,
        id: 'enhancement-template',
        category: 'enhancement' as const,
      };
      
      engine.addTemplate(mockTemplate);
      engine.addTemplate(enhancementTemplate);

      const generationTemplates = engine.getTemplatesByCategory('generation');
      const enhancementTemplates = engine.getTemplatesByCategory('enhancement');
      
      expect(generationTemplates).toHaveLength(1);
      expect(enhancementTemplates).toHaveLength(1);
      expect(generationTemplates[0].id).toBe('test-template');
      expect(enhancementTemplates[0].id).toBe('enhancement-template');
    });

    it('should clear all templates', () => {
      engine.addTemplate(mockTemplate);
      
      expect(engine.getTemplateCount()).toBe(1);
      
      engine.clear();
      
      expect(engine.getTemplateCount()).toBe(0);
    });
  });

  describe('template validation', () => {
    it('should validate valid template', () => {
      expect(() => engine.addTemplate(mockTemplate)).not.toThrow();
    });

    it('should throw error for template without ID', () => {
      const invalidTemplate = { ...mockTemplate, id: '' };
      
      expect(() => engine.addTemplate(invalidTemplate)).toThrow(SpecKitWrapperError);
      expect(() => engine.addTemplate(invalidTemplate)).toThrow('Template missing required field: id');
    });

    it('should throw error for template without name', () => {
      const invalidTemplate = { ...mockTemplate, name: '' };
      
      expect(() => engine.addTemplate(invalidTemplate)).toThrow(SpecKitWrapperError);
      expect(() => engine.addTemplate(invalidTemplate)).toThrow('Template missing required field: name');
    });

    it('should throw error for template without template content', () => {
      const invalidTemplate = { ...mockTemplate, template: '' };
      
      expect(() => engine.addTemplate(invalidTemplate)).toThrow(SpecKitWrapperError);
      expect(() => engine.addTemplate(invalidTemplate)).toThrow('Template missing required field: template');
    });

    it('should set default category if missing', () => {
      const templateWithoutCategory = { ...mockTemplate, category: undefined as any };
      
      engine.addTemplate(templateWithoutCategory);
      
      const retrieved = engine.getTemplate(templateWithoutCategory.id);
      expect(retrieved.category).toBe('custom');
    });

    it('should set default variables if missing', () => {
      const templateWithoutVariables = { ...mockTemplate, variables: undefined as any };
      
      engine.addTemplate(templateWithoutVariables);
      
      const retrieved = engine.getTemplate(templateWithoutVariables.id);
      expect(retrieved.variables).toEqual([]);
    });
  });

  describe('template processing', () => {
    beforeEach(() => {
      engine.addTemplate(mockTemplate);
    });

    it('should process template with variables', async () => {
      const variables = {
        ITEM_NAME: 'API Specification',
        ITEM_TYPE: 'REST API',
      };

      const processed = await engine.processTemplate('test-template', variables);
      
      expect(processed).toBe('Generate API Specification with REST API');
    });

    it('should use default values for missing variables', async () => {
      const variables = {
        ITEM_NAME: 'API Specification',
      };

      const processed = await engine.processTemplate('test-template', variables);
      
      expect(processed).toBe('Generate API Specification with specification');
    });

    it('should throw error for missing required variables', async () => {
      const variables = {
        ITEM_TYPE: 'REST API',
      };

      await expect(engine.processTemplate('test-template', variables)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(engine.processTemplate('test-template', variables)).rejects.toThrow(
        'Missing required template variables: ITEM_NAME'
      );
    });

    it('should replace built-in variables', async () => {
      const templateWithBuiltins = {
        ...mockTemplate,
        template: 'Generated on {{CURRENT_DATE}} by {{USER}}',
        variables: [],
      };
      
      engine.addTemplate(templateWithBuiltins);

      const processed = await engine.processTemplate(templateWithBuiltins.id);
      
      expect(processed).toContain('Generated on');
      expect(processed).toMatch(/\d{4}-\d{2}-\d{2}/); // Date format
    });

    it('should replace context variables', async () => {
      const templateWithContext = {
        ...mockTemplate,
        template: 'Project: {{PROJECT_PATH}}, Branch: {{GIT_BRANCH}}',
        variables: [],
      };
      
      engine.addTemplate(templateWithContext);

      const context: ProjectContext = {
        projectPath: '/test/project',
        gitBranch: 'feature/test',
      };

      const processed = await engine.processTemplate(templateWithContext.id, {}, context);
      
      expect(processed).toBe('Project: /test/project, Branch: feature/test');
    });

    it('should handle object values in variables', async () => {
      const templateWithObject = {
        ...mockTemplate,
        template: 'Config: {{CONFIG}}',
        variables: [
          {
            name: 'CONFIG',
            type: 'object' as const,
            required: true,
            description: 'Configuration object',
          },
        ],
      };
      
      engine.addTemplate(templateWithObject);

      const variables = {
        CONFIG: { setting1: 'value1', setting2: 'value2' },
      };

      const processed = await engine.processTemplate(templateWithObject.id, variables);
      
      expect(processed).toContain('Config: {');
      expect(processed).toContain('"setting1": "value1"');
    });

    it('should leave unreplaced variables as-is', async () => {
      const templateWithUnknown = {
        ...mockTemplate,
        template: 'Known: {{ITEM_NAME}}, Unknown: {{UNKNOWN_VAR}}',
      };
      
      engine.addTemplate(templateWithUnknown);

      const variables = {
        ITEM_NAME: 'Test Item',
      };

      const processed = await engine.processTemplate(templateWithUnknown.id, variables);
      
      expect(processed).toBe('Known: Test Item, Unknown: {{UNKNOWN_VAR}}');
    });

    it('should process context with all fields', async () => {
      const templateWithAllContext = {
        ...mockTemplate,
        template: 'Path: {{PROJECT_PATH}}, Branch: {{GIT_BRANCH}}, Files: {{RECENT_FILES}}, Specs: {{EXISTING_SPECS}}, Package: {{PACKAGE_INFO}}',
        variables: [],
      };
      
      engine.addTemplate(templateWithAllContext);

      const context: ProjectContext = {
        projectPath: '/test/project',
        gitBranch: 'main',
        recentFiles: ['file1.ts', 'file2.ts'],
        existingSpecs: ['spec1.md', 'spec2.md'],
        packageInfo: { name: 'test-package', version: '1.0.0' },
      };

      const processed = await engine.processTemplate(templateWithAllContext.id, {}, context);
      
      expect(processed).toContain('Path: /test/project');
      expect(processed).toContain('Branch: main');
      expect(processed).toContain('Files: file1.ts, file2.ts');
      expect(processed).toContain('Specs: spec1.md, spec2.md');
      expect(processed).toContain('Package: {');
    });
  });

  describe('file loading', () => {
    const testTemplatePath = '/test/templates';

    beforeEach(() => {
      engine = new PromptEngine([testTemplatePath]);
    });

    it('should load templates from configured paths', async () => {
      mockFs.readdir.mockResolvedValue(['template1.yaml', 'template2.md'] as any);
      mockFs.stat
        .mockResolvedValueOnce({ isFile: () => false, isDirectory: () => true } as any)
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any)
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any);

      mockFs.readFile
        .mockResolvedValueOnce(
          'id: yaml-template\nname: YAML Template\ncategory: generation\ntemplate: "YAML content {{VAR}}"'
        )
        .mockResolvedValueOnce(
          '---\nid: md-template\nname: MD Template\ncategory: generation\n---\nMarkdown content {{VAR}}'
        );

      await engine.loadTemplates();

      expect(engine.getTemplateCount()).toBe(2);
      expect(engine.hasTemplate('yaml-template')).toBe(true);
      expect(engine.hasTemplate('md-template')).toBe(true);
    });

    it('should load single template file', async () => {
      const singleFilePath = '/test/template.yaml';
      const engineWithFile = new PromptEngine([singleFilePath]);

      mockFs.stat.mockResolvedValue({ isFile: () => true, isDirectory: () => false } as any);
      mockFs.readFile.mockResolvedValue(
        'id: single-template\nname: Single Template\ncategory: generation\ntemplate: "Single {{VAR}}"'
      );

      await engineWithFile.loadTemplates();

      expect(engineWithFile.getTemplateCount()).toBe(1);
      expect(engineWithFile.hasTemplate('single-template')).toBe(true);
    });

    it('should handle JSON template files', async () => {
      mockFs.stat.mockResolvedValue({ isFile: () => true, isDirectory: () => false } as any);
      mockFs.readFile.mockResolvedValue(
        JSON.stringify({
          id: 'json-template',
          name: 'JSON Template',
          category: 'generation',
          template: 'JSON content {{VAR}}',
          variables: [],
        })
      );

      await engine.loadTemplatesFromPath('/test/template.json');

      expect(engine.hasTemplate('json-template')).toBe(true);
    });

    it('should handle markdown without frontmatter', async () => {
      mockFs.stat.mockResolvedValue({ isFile: () => true, isDirectory: () => false } as any);
      mockFs.readFile.mockResolvedValue('Plain markdown content without frontmatter');

      await engine.loadTemplatesFromPath('/test/plain.md');

      expect(engine.getTemplateCount()).toBe(1);
      const templates = engine.getTemplates();
      expect(templates[0].id).toBe('plain');
      expect(templates[0].name).toBe('plain');
      expect(templates[0].category).toBe('custom');
    });

    it('should throw error for unsupported file format', async () => {
      mockFs.stat.mockResolvedValue({ isFile: () => true, isDirectory: () => false } as any);
      mockFs.readFile.mockResolvedValue('content');

      await expect(engine.loadTemplatesFromPath('/test/template.txt')).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(engine.loadTemplatesFromPath('/test/template.txt')).rejects.toThrow(
        'Unsupported template file format: .txt'
      );
    });

    it('should handle file read errors', async () => {
      mockFs.stat.mockResolvedValue({ isFile: () => true, isDirectory: () => false } as any);
      mockFs.readFile.mockRejectedValue(new Error('File read error'));

      await expect(engine.loadTemplatesFromPath('/test/error.yaml')).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(engine.loadTemplatesFromPath('/test/error.yaml')).rejects.toThrow(
        'Failed to load template file'
      );
    });

    it('should handle directory access errors', async () => {
      mockFs.stat.mockRejectedValue(new Error('Path access error'));

      await expect(engine.loadTemplatesFromPath('/invalid/path')).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(engine.loadTemplatesFromPath('/invalid/path')).rejects.toThrow(
        'Failed to load templates from /invalid/path'
      );
    });

    it('should recursively load from subdirectories', async () => {
      mockFs.readdir
        .mockResolvedValueOnce(['subdir', 'template1.yaml'] as any)
        .mockResolvedValueOnce(['template2.yaml'] as any);

      mockFs.stat
        .mockResolvedValueOnce({ isFile: () => false, isDirectory: () => true } as any) // main dir
        .mockResolvedValueOnce({ isFile: () => false, isDirectory: () => true } as any) // subdir
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any) // template1.yaml
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any); // template2.yaml

      mockFs.readFile
        .mockResolvedValueOnce(
          'id: template1\nname: Template 1\ncategory: generation\ntemplate: "Content 1"'
        )
        .mockResolvedValueOnce(
          'id: template2\nname: Template 2\ncategory: generation\ntemplate: "Content 2"'
        );

      await engine.loadTemplatesFromPath(testTemplatePath);

      expect(engine.getTemplateCount()).toBe(2);
    });

    it('should skip non-template files', async () => {
      mockFs.readdir.mockResolvedValue(['README.md', 'template.yaml', 'script.js'] as any);
      mockFs.stat
        .mockResolvedValueOnce({ isFile: () => false, isDirectory: () => true } as any)
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any)
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any)
        .mockResolvedValueOnce({ isFile: () => true, isDirectory: () => false } as any);

      mockFs.readFile.mockResolvedValue(
        'id: template\nname: Template\ncategory: generation\ntemplate: "Content"'
      );

      await engine.loadTemplatesFromPath(testTemplatePath);

      expect(engine.getTemplateCount()).toBe(2); // README.md and template.yaml
    });
  });

  describe('default templates', () => {
    it('should create default templates', () => {
      expect(engine.getTemplateCount()).toBe(0);

      engine.createDefaultTemplates();

      expect(engine.getTemplateCount()).toBeGreaterThan(0);
      expect(engine.hasTemplate('api-spec')).toBe(true);
      expect(engine.hasTemplate('feature-spec')).toBe(true);
      expect(engine.hasTemplate('enhance-spec')).toBe(true);
      expect(engine.hasTemplate('validate-spec')).toBe(true);
    });

    it('should have properly configured default templates', () => {
      engine.createDefaultTemplates();

      const apiSpec = engine.getTemplate('api-spec');
      expect(apiSpec.name).toBe('API Specification');
      expect(apiSpec.category).toBe('generation');
      expect(apiSpec.variables.length).toBeGreaterThan(0);

      const featureSpec = engine.getTemplate('feature-spec');
      expect(featureSpec.name).toBe('Feature Specification');
      expect(featureSpec.category).toBe('generation');

      const enhanceSpec = engine.getTemplate('enhance-spec');
      expect(enhanceSpec.name).toBe('Specification Enhancement');
      expect(enhanceSpec.category).toBe('enhancement');

      const validateSpec = engine.getTemplate('validate-spec');
      expect(validateSpec.name).toBe('Specification Validation');
      expect(validateSpec.category).toBe('validation');
    });

    it('should process default templates with variables', async () => {
      engine.createDefaultTemplates();

      const variables = {
        API_NAME: 'Test API',
        API_VERSION: '1.0.0',
        ENDPOINTS: 'GET /users, POST /users',
      };

      const processed = await engine.processTemplate('api-spec', variables);

      expect(processed).toContain('Test API');
      expect(processed).toContain('1.0.0');
      expect(processed).toContain('GET /users, POST /users');
    });
  });

  describe('private method accessibility via template processing', () => {
    it('should handle variable replacement edge cases', async () => {
      const edgeCaseTemplate = {
        ...mockTemplate,
        template: 'Start {{  SPACED_VAR  }} {{EMPTY}} {{}} end',
        variables: [
          { name: 'SPACED_VAR', type: 'string' as const, required: true, description: 'Spaced variable' },
        ],
      };
      
      engine.addTemplate(edgeCaseTemplate);

      const variables = {
        SPACED_VAR: 'spaced_value',
      };

      const processed = await engine.processTemplate(edgeCaseTemplate.id, variables);
      
      expect(processed).toBe('Start spaced_value {{EMPTY}} {{}} end');
    });
  });
});