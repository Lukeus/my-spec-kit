import {
  AIAgentCapabilities,
  AIAgentStatus,
  AIGenerationRequest,
  AIGenerationResult,
  AIUsageStats,
  AgentConfig,
  AzureOpenAIConfig,
  ProjectContext,
  SpecKitWrapperError,
} from '../types';
import { AzureOpenAIService } from './AzureOpenAIService';

/**
 * Abstract base class for AI agent implementations
 */
abstract class AIAgent {
  protected config: AgentConfig;
  
  constructor(config: AgentConfig) {
    this.config = config;
  }
  
  abstract initialize(): Promise<void>;
  abstract generateResponse(request: AIGenerationRequest): Promise<AIGenerationResult>;
  abstract getCapabilities(): AIAgentCapabilities;
  abstract getStatus(): Promise<AIAgentStatus>;
  abstract getUsageStats(): AIUsageStats;
  abstract healthCheck(): Promise<boolean>;
}

/**
 * Azure OpenAI agent implementation
 */
class AzureOpenAIAgent extends AIAgent {
  private service: AzureOpenAIService;
  
  constructor(config: AgentConfig) {
    super(config);
    
    const azureConfig: AzureOpenAIConfig = {
      endpoint: config.settings.endpoint,
      apiKey: config.settings.apiKey,
      deploymentName: config.settings.deploymentName,
      apiVersion: config.settings.apiVersion || '2024-02-15-preview',
      maxTokens: config.settings.maxTokens,
      temperature: config.settings.temperature,
      topP: config.settings.topP,
      frequencyPenalty: config.settings.frequencyPenalty,
      presencePenalty: config.settings.presencePenalty,
      systemPrompt: config.settings.systemPrompt,
    };
    
    this.service = new AzureOpenAIService(azureConfig);
  }
  
  async initialize(): Promise<void> {
    await this.service.initialize();
  }
  
  async generateResponse(request: AIGenerationRequest): Promise<AIGenerationResult> {
    return await this.service.generateResponse(request);
  }
  
  getCapabilities(): AIAgentCapabilities {
    return {
      supportsStreaming: false, // TODO: Implement streaming
      supportsSystemPrompts: true,
      supportsContextWindow: true,
      supportsToolCalls: false,
      maxContextTokens: 128000, // GPT-4 context window
      maxTokensPerRequest: 4000,
      supportedFormats: ['markdown', 'yaml', 'json', 'text'],
    };
  }
  
  async getStatus(): Promise<AIAgentStatus> {
    try {
      const isAvailable = await this.service.healthCheck();
      return {
        agentId: this.config.id,
        isAvailable,
        lastChecked: new Date(),
        capabilities: this.getCapabilities(),
      };
    } catch (error) {
      return {
        agentId: this.config.id,
        isAvailable: false,
        lastChecked: new Date(),
        error: error instanceof Error ? error.message : String(error),
        capabilities: this.getCapabilities(),
      };
    }
  }
  
  getUsageStats(): AIUsageStats {
    return this.service.getUsageStats();
  }
  
  async healthCheck(): Promise<boolean> {
    return await this.service.healthCheck();
  }
}

/**
 * Placeholder for OpenAI agent (non-Azure)
 */
class OpenAIAgent extends AIAgent {
  async initialize(): Promise<void> {
    throw new SpecKitWrapperError(
      'OpenAI agent not implemented yet',
      'NOT_IMPLEMENTED'
    );
  }
  
  async generateResponse(_request: AIGenerationRequest): Promise<AIGenerationResult> {
    return {
      success: false,
      error: new SpecKitWrapperError(
        'OpenAI agent not implemented yet',
        'NOT_IMPLEMENTED'
      ),
    };
  }
  
  getCapabilities(): AIAgentCapabilities {
    return {
      supportsStreaming: false,
      supportsSystemPrompts: true,
      supportsContextWindow: true,
      supportsToolCalls: false,
      maxContextTokens: 128000,
      maxTokensPerRequest: 4000,
      supportedFormats: ['markdown', 'yaml', 'json', 'text'],
    };
  }
  
  async getStatus(): Promise<AIAgentStatus> {
    return {
      agentId: this.config.id,
      isAvailable: false,
      lastChecked: new Date(),
      error: 'Not implemented',
      capabilities: this.getCapabilities(),
    };
  }
  
  getUsageStats(): AIUsageStats {
    return {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      averageTokensPerRequest: 0,
      requestsByAgent: {},
      lastReset: new Date(),
    };
  }
  
  async healthCheck(): Promise<boolean> {
    return false;
  }
}

/**
 * Manager class for handling multiple AI agents
 */
export class AIAgentManager {
  private agents: Map<string, AIAgent> = new Map();
  private defaultAgentId?: string;
  
  /**
   * Register an AI agent
   */
  async registerAgent(config: AgentConfig): Promise<void> {
    if (!config.enabled) {
      return;
    }
    
    let agent: AIAgent;
    
    switch (config.type) {
      case 'azure-openai':
        agent = new AzureOpenAIAgent(config);
        break;
      case 'openai':
        agent = new OpenAIAgent(config);
        break;
      case 'anthropic':
      case 'github-copilot':
      case 'custom':
        throw new SpecKitWrapperError(
          `Agent type ${config.type} not implemented yet`,
          'AGENT_TYPE_NOT_IMPLEMENTED',
          { agentType: config.type }
        );
      default:
        throw new SpecKitWrapperError(
          `Unknown agent type: ${config.type}`,
          'UNKNOWN_AGENT_TYPE',
          { agentType: config.type }
        );
    }
    
    try {
      await agent.initialize();
      this.agents.set(config.id, agent);
      
      if (!this.defaultAgentId) {
        this.defaultAgentId = config.id;
      }
    } catch (error) {
      throw new SpecKitWrapperError(
        `Failed to register agent ${config.id}: ${error}`,
        'AGENT_REGISTRATION_FAILED',
        { agentId: config.id, error }
      );
    }
  }
  
  /**
   * Unregister an AI agent
   */
  unregisterAgent(agentId: string): void {
    this.agents.delete(agentId);
    if (this.defaultAgentId === agentId) {
      this.defaultAgentId = this.agents.size > 0 ? this.agents.keys().next().value : undefined;
    }
  }
  
  /**
   * Get an agent by ID
   */
  getAgent(agentId?: string): AIAgent {
    const targetId = agentId || this.defaultAgentId;
    
    if (!targetId) {
      throw new SpecKitWrapperError(
        'No agent specified and no default agent available',
        'NO_AGENT_AVAILABLE'
      );
    }
    
    const agent = this.agents.get(targetId);
    if (!agent) {
      throw new SpecKitWrapperError(
        `Agent not found: ${targetId}`,
        'AGENT_NOT_FOUND',
        { agentId: targetId, availableAgents: Array.from(this.agents.keys()) }
      );
    }
    
    return agent;
  }
  
  /**
   * Generate response using specified or default agent
   */
  async generateResponse(
    request: AIGenerationRequest,
    agentId?: string
  ): Promise<AIGenerationResult> {
    try {
      const agent = this.getAgent(agentId || request.agentId);
      return await agent.generateResponse(request);
    } catch (error) {
      return {
        success: false,
        error: error instanceof SpecKitWrapperError 
          ? error 
          : new SpecKitWrapperError(
              `Failed to generate response: ${error}`,
              'GENERATION_FAILED',
              { error }
            ),
      };
    }
  }
  
  /**
   * Get status of all registered agents
   */
  async getAgentStatuses(): Promise<AIAgentStatus[]> {
    const statuses: AIAgentStatus[] = [];
    
    for (const [agentId, agent] of this.agents) {
      try {
        const status = await agent.getStatus();
        statuses.push(status);
      } catch (error) {
        statuses.push({
          agentId,
          isAvailable: false,
          lastChecked: new Date(),
          error: error instanceof Error ? error.message : String(error),
          capabilities: agent.getCapabilities(),
        });
      }
    }
    
    return statuses;
  }
  
  /**
   * Get status of a specific agent
   */
  async getAgentStatus(agentId?: string): Promise<AIAgentStatus> {
    const agent = this.getAgent(agentId);
    return await agent.getStatus();
  }
  
  /**
   * Get capabilities of a specific agent
   */
  getAgentCapabilities(agentId?: string): AIAgentCapabilities {
    const agent = this.getAgent(agentId);
    return agent.getCapabilities();
  }
  
  /**
   * Get usage statistics for a specific agent
   */
  getAgentUsageStats(agentId?: string): AIUsageStats {
    const agent = this.getAgent(agentId);
    return agent.getUsageStats();
  }
  
  /**
   * Get usage statistics for all agents
   */
  getAllUsageStats(): Record<string, AIUsageStats> {
    const stats: Record<string, AIUsageStats> = {};
    
    for (const [agentId, agent] of this.agents) {
      stats[agentId] = agent.getUsageStats();
    }
    
    return stats;
  }
  
  /**
   * Get list of registered agent IDs
   */
  getRegisteredAgents(): string[] {
    return Array.from(this.agents.keys());
  }
  
  /**
   * Get default agent ID
   */
  getDefaultAgent(): string | undefined {
    return this.defaultAgentId;
  }
  
  /**
   * Set default agent
   */
  setDefaultAgent(agentId: string): void {
    if (!this.agents.has(agentId)) {
      throw new SpecKitWrapperError(
        `Cannot set default agent: agent ${agentId} not found`,
        'AGENT_NOT_FOUND',
        { agentId, availableAgents: Array.from(this.agents.keys()) }
      );
    }
    
    this.defaultAgentId = agentId;
  }
  
  /**
   * Health check for all agents
   */
  async healthCheckAll(): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    
    for (const [agentId, agent] of this.agents) {
      try {
        results[agentId] = await agent.healthCheck();
      } catch (error) {
        results[agentId] = false;
      }
    }
    
    return results;
  }
  
  /**
   * Build project context from current environment
   */
  async buildProjectContext(projectPath: string): Promise<ProjectContext> {
    // TODO: Implement actual project context building
    // This would include reading package.json, git info, recent files, etc.
    return {
      projectPath,
      // gitBranch: await this.getCurrentGitBranch(),
      // recentFiles: await this.getRecentFiles(),
      // existingSpecs: await this.findExistingSpecs(),
      // packageInfo: await this.getPackageInfo(),
    };
  }
  
  /**
   * Clear all agents
   */
  clear(): void {
    this.agents.clear();
    this.defaultAgentId = undefined;
  }
  
  /**
   * Get count of registered agents
   */
  getAgentCount(): number {
    return this.agents.size;
  }
  
  /**
   * Check if any agents are registered
   */
  hasAgents(): boolean {
    return this.agents.size > 0;
  }
}