import { AzureOpenAIService } from '../../src/lib/AzureOpenAIService';
import {
  AzureOpenAIConfig,
  AIGenerationRequest,
  SpecKitWrapperError,
} from '../../src/types';

// Mock tiktoken
jest.mock('tiktoken', () => ({
  encoding_for_model: jest.fn(() => ({
    encode: jest.fn((text: string) => new Array(Math.ceil(text.length / 4))),
    free: jest.fn(),
  })),
}));

describe('AzureOpenAIService', () => {
  let service: AzureOpenAIService;
  let mockConfig: AzureOpenAIConfig;

  beforeEach(() => {
    mockConfig = {
      endpoint: 'https://test.openai.azure.com/',
      apiKey: 'test-api-key',
      deploymentName: 'gpt-4',
      apiVersion: '2024-02-15-preview',
      maxTokens: 2000,
      temperature: 0.7,
      systemPrompt: 'You are a helpful assistant.',
    };

    service = new AzureOpenAIService(mockConfig);

    // Mock console.warn to avoid test output pollution
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with config and default usage stats', () => {
      const stats = service.getUsageStats();
      
      expect(stats.totalRequests).toBe(0);
      expect(stats.totalTokens).toBe(0);
      expect(stats.totalCost).toBe(0);
      expect(stats.averageTokensPerRequest).toBe(0);
      expect(stats.requestsByAgent).toEqual({});
      expect(stats.lastReset).toBeInstanceOf(Date);
    });
  });

  describe('initialize', () => {
    it('should initialize successfully', async () => {
      await service.initialize();
      
      expect(console.warn).toHaveBeenCalledWith('⚠️ Azure OpenAI service is not fully implemented yet');
    });

    it('should handle initialization errors', async () => {
      // Mock an error during initialization
      const originalConsoleWarn = console.warn;
      jest.spyOn(console, 'warn').mockImplementation(() => {
        throw new Error('Initialization failed');
      });

      await expect(service.initialize()).rejects.toThrow(SpecKitWrapperError);
      await expect(service.initialize()).rejects.toThrow('Failed to initialize Azure OpenAI service');

      console.warn = originalConsoleWarn;
    });
  });

  describe('healthCheck', () => {
    it('should fail if not initialized', async () => {
      await expect(service.healthCheck()).rejects.toThrow(SpecKitWrapperError);
      await expect(service.healthCheck()).rejects.toThrow('Azure OpenAI client not initialized');
    });

    it('should pass if initialized', async () => {
      await service.initialize();
      const result = await service.healthCheck();
      
      expect(result).toBe(true);
    });
  });

  describe('generateResponse', () => {
    let mockRequest: AIGenerationRequest;

    beforeEach(() => {
      mockRequest = {
        prompt: 'Generate a test specification',
        templateId: 'test-template',
        variables: { testVar: 'testValue' },
        maxTokens: 1000,
        temperature: 0.5,
      };
    });

    it('should fail if not initialized', async () => {
      await expect(service.generateResponse(mockRequest)).rejects.toThrow(SpecKitWrapperError);
      await expect(service.generateResponse(mockRequest)).rejects.toThrow(
        'Azure OpenAI client not initialized. Call initialize() first.'
      );
    });

    it('should generate a placeholder response when initialized', async () => {
      await service.initialize();
      
      const result = await service.generateResponse(mockRequest);
      
      expect(result.success).toBe(true);
      expect(result.response).toBeDefined();
      expect(result.response?.content).toContain('AI-Generated Specification');
      expect(result.response?.content).toContain('placeholder response');
      expect(result.response?.content).toContain(mockRequest.prompt);
      expect(result.response?.model).toBe(mockConfig.deploymentName);
      expect(result.response?.finishReason).toBe('stop');
      expect(result.response?.tokensUsed).toBeDefined();
      expect(result.warnings).toContain('This is a placeholder response. Azure OpenAI integration is not fully implemented.');
    });

    it('should return cached response on subsequent identical requests', async () => {
      await service.initialize();
      
      const result1 = await service.generateResponse(mockRequest);
      const result2 = await service.generateResponse(mockRequest);
      
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      expect(result2.warnings).toContain('Response served from cache');
      expect(result1.response?.id).toBe(result2.response?.id);
    });

    it('should handle generation errors', async () => {
      await service.initialize();
      
      // Mock the estimateTokenCount to throw an error
      const originalEstimateTokenCount = (service as any).estimateTokenCount;
      (service as any).estimateTokenCount = jest.fn(() => {
        throw new Error('Token estimation failed');
      });

      const result = await service.generateResponse(mockRequest);
      
      expect(result.success).toBe(false);
      expect(result.error).toBeInstanceOf(SpecKitWrapperError);
      expect(result.error?.code).toBe('GENERATION_ERROR');

      // Restore original method
      (service as any).estimateTokenCount = originalEstimateTokenCount;
    });

    it('should update usage stats after successful generation', async () => {
      await service.initialize();
      
      const initialStats = service.getUsageStats();
      expect(initialStats.totalRequests).toBe(0);
      
      await service.generateResponse(mockRequest);
      
      const updatedStats = service.getUsageStats();
      expect(updatedStats.totalRequests).toBe(1);
      expect(updatedStats.totalTokens).toBeGreaterThan(0);
      expect(updatedStats.totalCost).toBeGreaterThan(0);
      expect(updatedStats.averageTokensPerRequest).toBeGreaterThan(0);
    });
  });

  describe('estimateTokenCount', () => {
    it('should estimate token count using tiktoken', async () => {
      await service.initialize();
      
      const text = 'This is a test text for token counting';
      const estimatedTokens = (service as any).estimateTokenCount(text);
      
      expect(estimatedTokens).toBeGreaterThan(0);
      expect(typeof estimatedTokens).toBe('number');
    });

    it('should fallback to character-based estimation on tiktoken error', async () => {
      await service.initialize();
      
      // Mock tiktoken to throw an error
      const tiktoken = require('tiktoken');
      tiktoken.encoding_for_model.mockImplementation(() => {
        throw new Error('Tiktoken error');
      });

      const text = 'This is a test text';
      const estimatedTokens = (service as any).estimateTokenCount(text);
      
      // Should fallback to character-based estimation (roughly text.length / 4)
      expect(estimatedTokens).toBe(Math.ceil(text.length / 4));
    });
  });

  describe('cache management', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('should generate cache key for requests', () => {
      const request: AIGenerationRequest = {
        prompt: 'test prompt',
        templateId: 'test-template',
        variables: { key: 'value' },
      };

      const cacheKey1 = (service as any).generateCacheKey(request);
      const cacheKey2 = (service as any).generateCacheKey(request);
      const cacheKey3 = (service as any).generateCacheKey({
        ...request,
        prompt: 'different prompt',
      });

      expect(cacheKey1).toBe(cacheKey2);
      expect(cacheKey1).not.toBe(cacheKey3);
      expect(typeof cacheKey1).toBe('string');
    });

    it('should clear cache', async () => {
      const request: AIGenerationRequest = {
        prompt: 'test prompt',
        templateId: 'test-template',
      };

      // Generate response to populate cache
      await service.generateResponse(request);
      
      // Generate same request again - should be cached
      const cachedResult = await service.generateResponse(request);
      expect(cachedResult.warnings).toContain('Response served from cache');

      // Clear cache
      service.clearCache();

      // Generate same request again - should not be cached
      const freshResult = await service.generateResponse(request);
      expect(freshResult.warnings).not.toContain('Response served from cache');
    });
  });

  describe('usage statistics', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('should track usage statistics correctly', async () => {
      const request: AIGenerationRequest = {
        prompt: 'test prompt',
        templateId: 'test-template',
      };

      const initialStats = service.getUsageStats();
      expect(initialStats.totalRequests).toBe(0);

      // Generate first response
      await service.generateResponse(request);
      
      let stats = service.getUsageStats();
      expect(stats.totalRequests).toBe(1);
      expect(stats.totalTokens).toBeGreaterThan(0);
      expect(stats.averageTokensPerRequest).toBe(stats.totalTokens);

      // Generate second response (different request to avoid cache)
      await service.generateResponse({ ...request, prompt: 'different prompt' });
      
      stats = service.getUsageStats();
      expect(stats.totalRequests).toBe(2);
      expect(stats.averageTokensPerRequest).toBe(stats.totalTokens / 2);
    });

    it('should reset usage statistics', async () => {
      const request: AIGenerationRequest = {
        prompt: 'test prompt',
        templateId: 'test-template',
      };

      // Generate some usage
      await service.generateResponse(request);
      
      let stats = service.getUsageStats();
      expect(stats.totalRequests).toBeGreaterThan(0);

      // Reset stats
      service.resetUsageStats();
      
      stats = service.getUsageStats();
      expect(stats.totalRequests).toBe(0);
      expect(stats.totalTokens).toBe(0);
      expect(stats.totalCost).toBe(0);
      expect(stats.averageTokensPerRequest).toBe(0);
      expect(stats.requestsByAgent).toEqual({});
      expect(stats.lastReset).toBeInstanceOf(Date);
    });
  });

  describe('configuration management', () => {
    it('should update configuration', () => {
      const newConfig = {
        temperature: 0.9,
        maxTokens: 3000,
      };

      service.updateConfig(newConfig);
      
      const safeConfig = service.getConfig();
      expect(safeConfig.temperature).toBe(0.9);
      expect(safeConfig.maxTokens).toBe(3000);
      expect(safeConfig.endpoint).toBe(mockConfig.endpoint);
    });

    it('should reset initialization when endpoint or apiKey changes', () => {
      const newConfig = {
        endpoint: 'https://new.openai.azure.com/',
      };

      service.updateConfig(newConfig);
      
      // Should be marked as not initialized due to endpoint change
      expect(async () => {
        await service.healthCheck();
      }).rejects.toThrow('Azure OpenAI client not initialized');
    });

    it('should get safe config without API key', () => {
      const safeConfig = service.getConfig();
      
      expect(safeConfig).not.toHaveProperty('apiKey');
      expect(safeConfig.endpoint).toBe(mockConfig.endpoint);
      expect(safeConfig.deploymentName).toBe(mockConfig.deploymentName);
      expect(safeConfig.apiVersion).toBe(mockConfig.apiVersion);
    });
  });

  describe('response ID generation', () => {
    it('should generate unique response IDs', () => {
      const id1 = (service as any).generateResponseId();
      const id2 = (service as any).generateResponseId();
      
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^azure-openai-\d+-.+$/);
      expect(id2).toMatch(/^azure-openai-\d+-.+$/);
    });
  });
});