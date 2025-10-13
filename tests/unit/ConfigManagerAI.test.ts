import { ConfigManager } from '../../src/config/ConfigManager';
import {
  AgentConfig,
  SpecKitConfig,
  SpecKitWrapperError,
} from '../../src/types';

// Mock fs-extra - define inline to avoid hoisting issues
jest.mock('fs-extra', () => ({
  ensureDir: jest.fn(),
  writeFile: jest.fn(),
  pathExists: jest.fn(),
  readFile: jest.fn(),
  readdir: jest.fn(),
  stat: jest.fn(),
}));

// Get mock instance for use in tests
const mockFs = require('fs-extra');

describe('ConfigManager AI Methods', () => {
  let configManager: ConfigManager;
  let mockConfig: SpecKitConfig;
  let azureAgentConfig: AgentConfig;

  beforeEach(() => {
    configManager = new ConfigManager('/test/config.yaml');
    
    mockConfig = {
      version: '1.0.0',
      name: 'Test Config',
      description: 'Test configuration',
      author: 'Test User',
      templates: [],
      agents: [],
      workflows: [],
      settings: {
        outputDirectory: './specs',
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
    };

    azureAgentConfig = {
      id: 'azure-openai-test',
      name: 'Azure OpenAI Test',
      type: 'azure-openai',
      enabled: true,
      settings: {
        endpoint: 'https://test.openai.azure.com/',
        apiKey: 'test-api-key',
        deploymentName: 'gpt-4',
        apiVersion: '2024-02-15-preview',
        maxTokens: 2000,
        temperature: 0.7,
      },
    };

    // Mock the config to be loaded
    (configManager as any).config = { ...mockConfig };

    jest.clearAllMocks();
  });

  describe('addOrUpdateAgent', () => {
    beforeEach(() => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
    });

    it('should add new agent configuration', async () => {
      await configManager.addOrUpdateAgent(azureAgentConfig);

      const agents = configManager.getAgents();
      expect(agents).toHaveLength(1);
      expect(agents[0]).toEqual(azureAgentConfig);
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    it('should update existing agent configuration', async () => {
      // Add initial agent
      await configManager.addOrUpdateAgent(azureAgentConfig);

      // Update agent
      const updatedAgent = {
        ...azureAgentConfig,
        name: 'Updated Azure OpenAI',
        settings: {
          ...azureAgentConfig.settings,
          temperature: 0.9,
        },
      };

      await configManager.addOrUpdateAgent(updatedAgent);

      const agents = configManager.getAgents();
      expect(agents).toHaveLength(1);
      expect(agents[0].name).toBe('Updated Azure OpenAI');
      expect(agents[0].settings.temperature).toBe(0.9);
    });

    it('should validate agent configuration before adding', async () => {
      const invalidAgent = {
        ...azureAgentConfig,
        type: 'invalid-type' as any,
      };

      await expect(configManager.addOrUpdateAgent(invalidAgent)).rejects.toThrow();
    });

    it('should load config if not already loaded', async () => {
      (configManager as any).config = null;
      
      // Mock loadConfig behavior
      mockFs.pathExists.mockResolvedValue(true);
      mockFs.readFile.mockResolvedValue('version: "1.0.0"\nname: "Test"\nagents: []\ntemplates: []\nworkflows: []\nsettings:\n  outputDirectory: "./specs"\n  autoSave: true\n  validation:\n    enabled: true\n    strict: false\n  integrations:\n    git: true\n    github: true\n    vscode: true');

      await configManager.addOrUpdateAgent(azureAgentConfig);

      expect(mockFs.readFile).toHaveBeenCalled();
    });

    it('should throw error if no config can be loaded', async () => {
      (configManager as any).config = null;
      
      // Mock loadConfig to fail - simulate existing file that can't be read
      mockFs.pathExists.mockResolvedValue(true);
      mockFs.readFile.mockRejectedValue(new Error('File read error'));

      await expect(configManager.addOrUpdateAgent(azureAgentConfig)).rejects.toThrow(
        SpecKitWrapperError
      );
    });
  });

  describe('removeAgent', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      // Add an agent first
      await configManager.addOrUpdateAgent(azureAgentConfig);
    });

    it('should remove existing agent', async () => {
      const removed = await configManager.removeAgent(azureAgentConfig.id);

      expect(removed).toBe(true);
      expect(configManager.getAgents()).toHaveLength(0);
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    it('should return false when removing non-existent agent', async () => {
      const removed = await configManager.removeAgent('non-existent-id');

      expect(removed).toBe(false);
      expect(configManager.getAgents()).toHaveLength(1);
    });

    it('should handle config not loaded', async () => {
      (configManager as any).config = null;
      
      mockFs.pathExists.mockResolvedValue(true);
      mockFs.readFile.mockResolvedValue('version: "1.0.0"\nname: "Test"\nagents: []\ntemplates: []\nworkflows: []\nsettings:\n  outputDirectory: "./specs"\n  autoSave: true\n  validation:\n    enabled: true\n    strict: false\n  integrations:\n    git: true\n    github: true\n    vscode: true');

      const removed = await configManager.removeAgent('some-id');

      expect(removed).toBe(false);
      expect(mockFs.readFile).toHaveBeenCalled();
    });
  });

  describe('getAgent', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      await configManager.addOrUpdateAgent(azureAgentConfig);
    });

    it('should return agent by ID', () => {
      const agent = configManager.getAgent(azureAgentConfig.id);

      expect(agent).toEqual(azureAgentConfig);
    });

    it('should return undefined for non-existent agent', () => {
      const agent = configManager.getAgent('non-existent-id');

      expect(agent).toBeUndefined();
    });

    it('should return undefined when no config loaded', () => {
      (configManager as any).config = null;
      
      const agent = configManager.getAgent(azureAgentConfig.id);

      expect(agent).toBeUndefined();
    });
  });

  describe('getAgents', () => {
    it('should return empty array when no agents', () => {
      const agents = configManager.getAgents();

      expect(agents).toEqual([]);
    });

    it('should return all agents', async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      const secondAgent = {
        ...azureAgentConfig,
        id: 'second-agent',
        name: 'Second Agent',
      };

      await configManager.addOrUpdateAgent(azureAgentConfig);
      await configManager.addOrUpdateAgent(secondAgent);

      const agents = configManager.getAgents();

      expect(agents).toHaveLength(2);
      expect(agents).toContainEqual(azureAgentConfig);
      expect(agents).toContainEqual(secondAgent);
    });

    it('should return empty array when no config', () => {
      (configManager as any).config = null;
      
      const agents = configManager.getAgents();

      expect(agents).toEqual([]);
    });
  });

  describe('getEnabledAgents', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
    });

    it('should return only enabled agents', async () => {
      const disabledAgent = {
        ...azureAgentConfig,
        id: 'disabled-agent',
        name: 'Disabled Agent',
        enabled: false,
      };

      await configManager.addOrUpdateAgent(azureAgentConfig);
      await configManager.addOrUpdateAgent(disabledAgent);

      const enabledAgents = configManager.getEnabledAgents();

      expect(enabledAgents).toHaveLength(1);
      expect(enabledAgents[0]).toEqual(azureAgentConfig);
    });

    it('should return empty array when no enabled agents', async () => {
      const disabledAgent = { ...azureAgentConfig, enabled: false };
      await configManager.addOrUpdateAgent(disabledAgent);

      const enabledAgents = configManager.getEnabledAgents();

      expect(enabledAgents).toEqual([]);
    });
  });

  describe('setDefaultAgent', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      await configManager.addOrUpdateAgent(azureAgentConfig);
    });

    it('should set default agent', async () => {
      await configManager.setDefaultAgent(azureAgentConfig.id);

      expect(configManager.getDefaultAgent()).toBe(azureAgentConfig.id);
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    it('should throw error for non-existent agent', async () => {
      await expect(configManager.setDefaultAgent('non-existent')).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(configManager.setDefaultAgent('non-existent')).rejects.toThrow(
        'Agent \'non-existent\' not found'
      );
    });

    it('should throw error for disabled agent', async () => {
      const disabledAgent = { ...azureAgentConfig, id: 'disabled', enabled: false };
      await configManager.addOrUpdateAgent(disabledAgent);

      await expect(configManager.setDefaultAgent('disabled')).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(configManager.setDefaultAgent('disabled')).rejects.toThrow(
        'Cannot set disabled agent'
      );
    });

    it('should handle config not loaded', async () => {
      (configManager as any).config = null;
      
      mockFs.pathExists.mockResolvedValue(true);
      mockFs.readFile.mockResolvedValue('version: "1.0.0"\nname: "Test"\nagents: []\ntemplates: []\nworkflows: []\nsettings:\n  outputDirectory: "./specs"\n  autoSave: true\n  validation:\n    enabled: true\n    strict: false\n  integrations:\n    git: true\n    github: true\n    vscode: true');

      await expect(configManager.setDefaultAgent('some-id')).rejects.toThrow();
    });
  });

  describe('getDefaultAgent', () => {
    it('should return undefined when no default agent', () => {
      expect(configManager.getDefaultAgent()).toBeUndefined();
    });

    it('should return default agent ID', async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      await configManager.addOrUpdateAgent(azureAgentConfig);
      await configManager.setDefaultAgent(azureAgentConfig.id);

      expect(configManager.getDefaultAgent()).toBe(azureAgentConfig.id);
    });

    it('should return undefined when no config', () => {
      (configManager as any).config = null;
      
      expect(configManager.getDefaultAgent()).toBeUndefined();
    });
  });

  describe('setAgentEnabled', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      await configManager.addOrUpdateAgent(azureAgentConfig);
      await configManager.setDefaultAgent(azureAgentConfig.id);
    });

    it('should enable agent', async () => {
      // First disable the agent
      await configManager.setAgentEnabled(azureAgentConfig.id, false);
      expect(configManager.getAgent(azureAgentConfig.id)?.enabled).toBe(false);

      // Then enable it
      await configManager.setAgentEnabled(azureAgentConfig.id, true);
      expect(configManager.getAgent(azureAgentConfig.id)?.enabled).toBe(true);
    });

    it('should disable agent and clear default', async () => {
      await configManager.setAgentEnabled(azureAgentConfig.id, false);

      expect(configManager.getAgent(azureAgentConfig.id)?.enabled).toBe(false);
      expect(configManager.getDefaultAgent()).toBeUndefined();
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    it('should throw error for non-existent agent', async () => {
      await expect(configManager.setAgentEnabled('non-existent', true)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(configManager.setAgentEnabled('non-existent', true)).rejects.toThrow(
        'Agent \'non-existent\' not found'
      );
    });

    it('should not clear default when disabling non-default agent', async () => {
      const secondAgent = { ...azureAgentConfig, id: 'second', name: 'Second' };
      await configManager.addOrUpdateAgent(secondAgent);

      // Default is still azureAgentConfig.id, disable the second agent
      await configManager.setAgentEnabled('second', false);

      expect(configManager.getDefaultAgent()).toBe(azureAgentConfig.id);
    });
  });

  describe('updateAgentSettings', () => {
    beforeEach(async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      await configManager.addOrUpdateAgent(azureAgentConfig);
    });

    it('should update agent settings', async () => {
      const newSettings = {
        temperature: 0.9,
        maxTokens: 3000,
        newSetting: 'new value',
      };

      await configManager.updateAgentSettings(azureAgentConfig.id, newSettings);

      const updatedAgent = configManager.getAgent(azureAgentConfig.id);
      expect(updatedAgent?.settings.temperature).toBe(0.9);
      expect(updatedAgent?.settings.maxTokens).toBe(3000);
      expect(updatedAgent?.settings.newSetting).toBe('new value');
      expect(updatedAgent?.settings.endpoint).toBe(azureAgentConfig.settings.endpoint); // Should preserve existing
    });

    it('should throw error for non-existent agent', async () => {
      await expect(configManager.updateAgentSettings('non-existent', {})).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(configManager.updateAgentSettings('non-existent', {})).rejects.toThrow(
        'Agent \'non-existent\' not found'
      );
    });
  });

  describe('validateAgentConfig', () => {
    it('should validate valid agent config', () => {
      const isValid = configManager.validateAgentConfig(azureAgentConfig);

      expect(isValid).toBe(true);
    });

    it('should reject invalid agent config', () => {
      const invalidConfig = {
        ...azureAgentConfig,
        type: 'invalid-type',
      };

      const isValid = configManager.validateAgentConfig(invalidConfig);

      expect(isValid).toBe(false);
    });

    it('should reject config missing required fields', () => {
      const incompleteConfig = {
        name: 'Test Agent',
        type: 'azure-openai',
      };

      const isValid = configManager.validateAgentConfig(incompleteConfig);

      expect(isValid).toBe(false);
    });
  });

  describe('createAzureOpenAIAgentConfig', () => {
    it('should create valid Azure OpenAI agent config', () => {
      const config = configManager.createAzureOpenAIAgentConfig('test-id', 'Test Agent');

      expect(config.id).toBe('test-id');
      expect(config.name).toBe('Test Agent');
      expect(config.type).toBe('azure-openai');
      expect(config.enabled).toBe(false);
      expect(config.settings).toBeDefined();
      expect(config.settings.endpoint).toContain('openai.azure.com');
      expect(config.settings.deploymentName).toBe('gpt-4');
    });

    it('should create config that passes validation', () => {
      const config = configManager.createAzureOpenAIAgentConfig('test', 'Test');
      const isValid = configManager.validateAgentConfig(config);

      expect(isValid).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle config save errors in addOrUpdateAgent', async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockRejectedValue(new Error('Write failed'));

      await expect(configManager.addOrUpdateAgent(azureAgentConfig)).rejects.toThrow();
    });

    it('should handle config save errors in removeAgent', async () => {
      mockFs.ensureDir.mockResolvedValue(undefined as any);
      mockFs.writeFile.mockResolvedValue(undefined as any);
      
      // First add an agent
      await configManager.addOrUpdateAgent(azureAgentConfig);

      // Then make save fail
      mockFs.writeFile.mockRejectedValue(new Error('Write failed'));

      await expect(configManager.removeAgent(azureAgentConfig.id)).rejects.toThrow();
    });

    it('should handle no config error in various methods', async () => {
      (configManager as any).config = null;
      mockFs.pathExists.mockResolvedValue(false);
      mockFs.writeFile.mockRejectedValue(new Error('No config'));

      await expect(configManager.setDefaultAgent('test')).rejects.toThrow(SpecKitWrapperError);
      await expect(configManager.setAgentEnabled('test', true)).rejects.toThrow(SpecKitWrapperError);
      await expect(configManager.updateAgentSettings('test', {})).rejects.toThrow(SpecKitWrapperError);
    });
  });

  describe('integration with existing config methods', () => {
    it('should work with existing config loading', async () => {
      const yamlConfig = `
version: "1.0.0"
name: "Test Config"
agents:
  - id: "existing-agent"
    name: "Existing Agent"
    type: "azure-openai"
    enabled: true
    settings:
      endpoint: "https://existing.openai.azure.com/"
templates: []
workflows: []
settings:
  outputDirectory: "./specs"
  autoSave: true
  validation:
    enabled: true
    strict: false
  integrations:
    git: true
    github: true
    vscode: true
`;

      mockFs.pathExists.mockResolvedValue(true);
      mockFs.readFile.mockResolvedValue(yamlConfig);

      const loadedConfig = await configManager.loadConfig();

      expect(loadedConfig?.agents).toHaveLength(1);
      expect(configManager.getAgents()).toHaveLength(1);
      expect(configManager.getAgent('existing-agent')).toBeDefined();
    });
  });
});