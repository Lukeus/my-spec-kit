import { AIAgentManager } from '../../src/lib/AIAgentManager';
import {
  AgentConfig,
  AIGenerationRequest,
  SpecKitWrapperError,
} from '../../src/types';

// Mock the AzureOpenAIService
jest.mock('../../src/lib/AzureOpenAIService', () => ({
  AzureOpenAIService: jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(undefined),
    generateResponse: jest.fn().mockResolvedValue({
      success: true,
      response: {
        id: 'test-response-id',
        content: 'Test AI response',
        tokensUsed: { promptTokens: 10, completionTokens: 20, totalTokens: 30 },
        model: 'gpt-4',
        finishReason: 'stop',
        generatedAt: new Date(),
      },
    }),
    getUsageStats: jest.fn().mockReturnValue({
      totalRequests: 1,
      totalTokens: 30,
      totalCost: 0.001,
      averageTokensPerRequest: 30,
      requestsByAgent: {},
      lastReset: new Date(),
    }),
    healthCheck: jest.fn().mockResolvedValue(true),
    getCapabilities: jest.fn().mockReturnValue({
      supportsSystemPrompts: true,
      supportsContextWindow: true,
      maxContextTokens: 128000,
      supportedFormats: ['markdown', 'json', 'yaml', 'text'],
      supportsStreaming: false,
      supportsToolCalls: false,
      maxTokensPerRequest: 4000,
    }),
    getStatus: jest.fn().mockResolvedValue({
      agentId: 'azure-openai',
      isAvailable: true,
      lastChecked: expect.any(Date),
      capabilities: {
        supportsSystemPrompts: true,
        supportsContextWindow: true,
        maxContextTokens: 128000,
        supportedFormats: ['markdown', 'json', 'yaml', 'text'],
        supportsStreaming: false,
        supportsToolCalls: false,
        maxTokensPerRequest: 4000,
      },
    }),
  })),
}));

describe('AIAgentManager', () => {
  let manager: AIAgentManager;
  let azureAgentConfig: AgentConfig;
  let openaiAgentConfig: AgentConfig;

  beforeEach(() => {
    manager = new AIAgentManager();

    azureAgentConfig = {
      id: 'azure-openai-test',
      name: 'Azure OpenAI Test',
      type: 'azure-openai',
      enabled: true,
      settings: {
        endpoint: 'https://test.openai.azure.com/',
        apiKey: 'test-key',
        deploymentName: 'gpt-4',
        apiVersion: '2024-02-15-preview',
      },
    };

    openaiAgentConfig = {
      id: 'openai-test',
      name: 'OpenAI Test',
      type: 'openai',
      enabled: true,
      settings: {},
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with empty agents map', () => {
      expect(manager.getAgentCount()).toBe(0);
      expect(manager.hasAgents()).toBe(false);
      expect(manager.getDefaultAgent()).toBeUndefined();
    });
  });

  describe('registerAgent', () => {
    it('should register Azure OpenAI agent successfully', async () => {
      await manager.registerAgent(azureAgentConfig);

      expect(manager.getAgentCount()).toBe(1);
      expect(manager.hasAgents()).toBe(true);
      expect(manager.getRegisteredAgents()).toContain(azureAgentConfig.id);
      expect(manager.getDefaultAgent()).toBe(azureAgentConfig.id);
    });

    it('should not register disabled agents', async () => {
      const disabledAgent = { ...azureAgentConfig, enabled: false };

      await manager.registerAgent(disabledAgent);

      expect(manager.getAgentCount()).toBe(0);
      expect(manager.hasAgents()).toBe(false);
    });

    it('should throw error for OpenAI agent (not implemented)', async () => {
      await expect(manager.registerAgent(openaiAgentConfig)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(manager.registerAgent(openaiAgentConfig)).rejects.toThrow(
        'Failed to register agent openai-test'
      );
    });

    it('should throw error for unknown agent type', async () => {
      const unknownAgent = { ...azureAgentConfig, type: 'unknown' as any };

      await expect(manager.registerAgent(unknownAgent)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(manager.registerAgent(unknownAgent)).rejects.toThrow(
        'Unknown agent type: unknown'
      );
    });

    it('should throw error for anthropic agent (not implemented)', async () => {
      const anthropicAgent = { ...azureAgentConfig, type: 'anthropic' as any };

      await expect(manager.registerAgent(anthropicAgent)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(manager.registerAgent(anthropicAgent)).rejects.toThrow(
        'Agent type anthropic not implemented yet'
      );
    });

    it('should throw error for github-copilot agent (not implemented)', async () => {
      const copilotAgent = { ...azureAgentConfig, type: 'github-copilot' as any };

      await expect(manager.registerAgent(copilotAgent)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(manager.registerAgent(copilotAgent)).rejects.toThrow(
        'Agent type github-copilot not implemented yet'
      );
    });

    it('should throw error for custom agent (not implemented)', async () => {
      const customAgent = { ...azureAgentConfig, type: 'custom' as any };

      await expect(manager.registerAgent(customAgent)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(manager.registerAgent(customAgent)).rejects.toThrow(
        'Agent type custom not implemented yet'
      );
    });

    it('should handle agent initialization failure', async () => {
      // Create a new manager to avoid interference with existing mocks
      const testManager = new AIAgentManager();
      
      // Mock AzureOpenAIService to throw during initialization
      const originalService = require('../../src/lib/AzureOpenAIService').AzureOpenAIService;
      const mockFailingService = jest.fn().mockImplementation(() => ({
        initialize: jest.fn().mockRejectedValue(new Error('Init failed')),
        generateResponse: jest.fn(),
        getUsageStats: jest.fn(),
        healthCheck: jest.fn(),
      }));
      
      require('../../src/lib/AzureOpenAIService').AzureOpenAIService = mockFailingService;

      await expect(testManager.registerAgent(azureAgentConfig)).rejects.toThrow(
        SpecKitWrapperError
      );
      await expect(testManager.registerAgent(azureAgentConfig)).rejects.toThrow(
        'Failed to register agent'
      );
      
      // Restore original service
      require('../../src/lib/AzureOpenAIService').AzureOpenAIService = originalService;
    });
  });

  describe('unregisterAgent', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should unregister agent successfully', () => {
      expect(manager.getAgentCount()).toBe(1);

      manager.unregisterAgent(azureAgentConfig.id);

      expect(manager.getAgentCount()).toBe(0);
      expect(manager.hasAgents()).toBe(false);
      expect(manager.getDefaultAgent()).toBeUndefined();
    });

    it('should update default agent when default is unregistered', async () => {
      const secondAgent = { ...azureAgentConfig, id: 'second-agent' };
      await manager.registerAgent(secondAgent);

      expect(manager.getDefaultAgent()).toBe(azureAgentConfig.id);

      manager.unregisterAgent(azureAgentConfig.id);

      expect(manager.getDefaultAgent()).toBe(secondAgent.id);
    });

    it('should handle unregistering non-existent agent', () => {
      expect(() => manager.unregisterAgent('non-existent')).not.toThrow();
      expect(manager.getAgentCount()).toBe(1);
    });
  });

  describe('getAgent', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should get agent by ID', () => {
      const agent = manager.getAgent(azureAgentConfig.id);
      expect(agent).toBeDefined();
    });

    it('should get default agent when no ID provided', () => {
      const agent = manager.getAgent();
      expect(agent).toBeDefined();
    });

    it('should throw error when no agent specified and no default', () => {
      manager.clear();

      expect(() => manager.getAgent()).toThrow(SpecKitWrapperError);
      expect(() => manager.getAgent()).toThrow('No agent specified and no default agent available');
    });

    it('should throw error when agent not found', () => {
      expect(() => manager.getAgent('non-existent')).toThrow(SpecKitWrapperError);
      expect(() => manager.getAgent('non-existent')).toThrow('Agent not found: non-existent');
    });
  });

  describe('generateResponse', () => {
    let mockRequest: AIGenerationRequest;

    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
      
      mockRequest = {
        prompt: 'Generate a test specification',
        templateId: 'test-template',
      };
    });

    it('should generate response using default agent', async () => {
      const result = await manager.generateResponse(mockRequest);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response?.content).toBe('Test AI response');
    });

    it('should generate response using specified agent', async () => {
      const result = await manager.generateResponse(mockRequest, azureAgentConfig.id);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
    });

    it('should generate response using agent ID from request', async () => {
      const requestWithAgent = { ...mockRequest, agentId: azureAgentConfig.id };
      const result = await manager.generateResponse(requestWithAgent);

      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
    });

    it('should handle generation errors gracefully', async () => {
      // Mock the agent to throw an error
      const mockService = require('../../src/lib/AzureOpenAIService').AzureOpenAIService;
      mockService.mockImplementationOnce(() => ({
        initialize: jest.fn().mockResolvedValue(undefined),
        generateResponse: jest.fn().mockRejectedValue(new Error('Generation failed')),
        getUsageStats: jest.fn().mockReturnValue({
          totalRequests: 1,
          totalTokens: 30,
          totalCost: 0.001,
          averageTokensPerRequest: 30,
          requestsByAgent: {},
          lastReset: new Date(),
        }),
        healthCheck: jest.fn().mockResolvedValue(true),
      }));

      // Register a new agent that will fail
      const failingAgent = { ...azureAgentConfig, id: 'failing-agent' };
      await manager.registerAgent(failingAgent);

      const result = await manager.generateResponse(mockRequest, 'failing-agent');

      expect(result.success).toBe(false);
      expect(result.error).toBeInstanceOf(SpecKitWrapperError);
    });

    it('should handle non-existent agent error', async () => {
      const result = await manager.generateResponse(mockRequest, 'non-existent');

      expect(result.success).toBe(false);
      expect(result.error).toBeInstanceOf(SpecKitWrapperError);
    });
  });

  describe('agent status and capabilities', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should get agent capabilities', () => {
      const capabilities = manager.getAgentCapabilities(azureAgentConfig.id);

      expect(capabilities).toBeDefined();
      expect(capabilities.supportsSystemPrompts).toBe(true);
      expect(capabilities.supportsContextWindow).toBe(true);
      expect(capabilities.maxContextTokens).toBe(128000);
      expect(capabilities.supportedFormats).toContain('markdown');
    });

    it('should get agent capabilities for default agent', () => {
      const capabilities = manager.getAgentCapabilities();

      expect(capabilities).toBeDefined();
    });

    it('should get agent status', async () => {
      const status = await manager.getAgentStatus(azureAgentConfig.id);

      expect(status).toBeDefined();
      expect(status.agentId).toBe(azureAgentConfig.id);
      expect(status.isAvailable).toBe(true);
      expect(status.capabilities).toBeDefined();
    });

    it('should get status for default agent', async () => {
      const status = await manager.getAgentStatus();

      expect(status).toBeDefined();
    });

    it('should get all agent statuses', async () => {
      const secondAgent = { ...azureAgentConfig, id: 'second-agent' };
      await manager.registerAgent(secondAgent);

      const statuses = await manager.getAgentStatuses();

      expect(statuses).toHaveLength(2);
      expect(statuses[0].agentId).toBeDefined();
      expect(statuses[1].agentId).toBeDefined();
    });

    it('should handle status check errors', async () => {
      // Mock agent to throw during status check
      const originalService = require('../../src/lib/AzureOpenAIService').AzureOpenAIService;
      const mockService = jest.fn();
      mockService.mockImplementation(() => ({
        initialize: jest.fn().mockResolvedValue(undefined),
        generateResponse: jest.fn(),
        getUsageStats: jest.fn().mockReturnValue({
          totalRequests: 1,
          totalTokens: 30,
          totalCost: 0.001,
          averageTokensPerRequest: 30,
          requestsByAgent: {},
          lastReset: new Date(),
        }),
        healthCheck: jest.fn().mockRejectedValue(new Error('Status check failed')),
        getCapabilities: jest.fn().mockReturnValue({
          supportsSystemPrompts: true,
          supportsContextWindow: true,
          maxContextTokens: 128000,
          supportedFormats: ['markdown'],
        }),
      }));
      
      require('../../src/lib/AzureOpenAIService').AzureOpenAIService = mockService;

      const failingAgent = { ...azureAgentConfig, id: 'failing-status-agent' };
      await manager.registerAgent(failingAgent);

      const statuses = await manager.getAgentStatuses();
      const failingStatus = statuses.find(s => s.agentId === 'failing-status-agent');

      expect(failingStatus).toBeDefined();
      expect(failingStatus?.isAvailable).toBe(false);
      expect(failingStatus?.error).toContain('Status check failed');
      
      require('../../src/lib/AzureOpenAIService').AzureOpenAIService = originalService;
    });
  });

  describe('usage statistics', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should get usage stats for specific agent', () => {
      const stats = manager.getAgentUsageStats(azureAgentConfig.id);

      expect(stats).toBeDefined();
      expect(stats.totalRequests).toBeDefined();
      expect(stats.totalTokens).toBeDefined();
    });

    it('should get usage stats for default agent', () => {
      const stats = manager.getAgentUsageStats();

      expect(stats).toBeDefined();
    });

    it('should get all usage stats', async () => {
      const secondAgent = { ...azureAgentConfig, id: 'second-agent' };
      await manager.registerAgent(secondAgent);

      const allStats = manager.getAllUsageStats();

      expect(allStats).toBeDefined();
      expect(Object.keys(allStats)).toHaveLength(2);
      expect(allStats[azureAgentConfig.id]).toBeDefined();
      expect(allStats['second-agent']).toBeDefined();
    });
  });

  describe('default agent management', () => {
    it('should set first registered agent as default', async () => {
      await manager.registerAgent(azureAgentConfig);

      expect(manager.getDefaultAgent()).toBe(azureAgentConfig.id);
    });

    it('should set default agent', async () => {
      await manager.registerAgent(azureAgentConfig);
      const secondAgent = { ...azureAgentConfig, id: 'second-agent' };
      await manager.registerAgent(secondAgent);

      manager.setDefaultAgent('second-agent');

      expect(manager.getDefaultAgent()).toBe('second-agent');
    });

    it('should throw error when setting non-existent agent as default', async () => {
      await manager.registerAgent(azureAgentConfig);

      expect(() => manager.setDefaultAgent('non-existent')).toThrow(SpecKitWrapperError);
      expect(() => manager.setDefaultAgent('non-existent')).toThrow(
        'Cannot set default agent: agent non-existent not found'
      );
    });
  });

  describe('health checks', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should perform health check on all agents', async () => {
      const results = await manager.healthCheckAll();

      expect(results).toBeDefined();
      expect(results[azureAgentConfig.id]).toBe(true);
    });

    it('should handle health check failures', async () => {
      // Mock agent to fail health check
      const mockService = require('../../src/lib/AzureOpenAIService').AzureOpenAIService;
      mockService.mockImplementationOnce(() => ({
        initialize: jest.fn().mockResolvedValue(undefined),
        generateResponse: jest.fn(),
        getUsageStats: jest.fn().mockReturnValue({}),
        healthCheck: jest.fn().mockRejectedValue(new Error('Health check failed')),
      }));

      const failingAgent = { ...azureAgentConfig, id: 'failing-health-agent' };
      await manager.registerAgent(failingAgent);

      const results = await manager.healthCheckAll();

      expect(results['failing-health-agent']).toBe(false);
    });
  });

  describe('utility methods', () => {
    beforeEach(async () => {
      await manager.registerAgent(azureAgentConfig);
    });

    it('should get registered agents list', () => {
      const agents = manager.getRegisteredAgents();

      expect(agents).toContain(azureAgentConfig.id);
      expect(agents).toHaveLength(1);
    });

    it('should clear all agents', () => {
      expect(manager.getAgentCount()).toBe(1);

      manager.clear();

      expect(manager.getAgentCount()).toBe(0);
      expect(manager.hasAgents()).toBe(false);
      expect(manager.getDefaultAgent()).toBeUndefined();
    });

    it('should build project context (placeholder)', async () => {
      const context = await manager.buildProjectContext('/test/path');

      expect(context).toBeDefined();
      expect(context.projectPath).toBe('/test/path');
    });
  });
});