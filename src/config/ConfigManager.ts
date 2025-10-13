import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import * as yaml from 'yaml';
import { z } from 'zod';
import merge from 'lodash.merge';
import { SpecKitConfig, SpecKitWrapperError, UserConfigProfile } from '../types';

// Zod schemas for validation
const TemplateVariableSchema = z.object({
  name: z.string(),
  type: z.enum(['string', 'number', 'boolean', 'array', 'object']),
  description: z.string().optional(),
  required: z.boolean(),
  defaultValue: z.any().optional(),
  validation: z
    .object({
      pattern: z.string().optional(),
      minLength: z.number().optional(),
      maxLength: z.number().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      enum: z.array(z.string()).optional(),
    })
    .optional(),
});

const SpecTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.enum(['api', 'feature', 'prd', 'technical', 'custom']),
  templatePath: z.string(),
  variables: z.array(TemplateVariableSchema),
  outputFormat: z.enum(['markdown', 'yaml', 'json']),
});

const AgentConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['github-copilot', 'openai', 'anthropic', 'azure-openai', 'custom']),
  apiKey: z.string().optional(),
  model: z.string().optional(),
  settings: z.record(z.any()),
  enabled: z.boolean(),
});

const WorkflowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['template', 'command', 'validation', 'agent']),
  config: z.record(z.any()),
  dependencies: z.array(z.string()).optional(),
});

const WorkflowTriggerSchema = z.object({
  type: z.enum(['manual', 'file-change', 'git-hook', 'schedule']),
  config: z.record(z.any()),
});

const WorkflowConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  steps: z.array(WorkflowStepSchema),
  triggers: z.array(WorkflowTriggerSchema),
  enabled: z.boolean(),
});

const SpecKitConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string().optional(),
  author: z.string().optional(),
  templates: z.array(SpecTemplateSchema),
  agents: z.array(AgentConfigSchema),
  workflows: z.array(WorkflowConfigSchema),
  settings: z.object({
    outputDirectory: z.string(),
    defaultAgent: z.string().optional(),
    autoSave: z.boolean(),
    validation: z.object({
      enabled: z.boolean(),
      strict: z.boolean(),
    }),
    integrations: z.object({
      git: z.boolean(),
      github: z.boolean(),
      vscode: z.boolean(),
    }),
  }),
});

/**
 * ConfigManager - Manages user configurations and profiles for the spec-kit wrapper
 */
export class ConfigManager {
  private config: SpecKitConfig | null = null;
  private configPath: string;
  private profilesPath: string;
  private currentProfile: string | null = null;

  constructor(configPath?: string) {
    const homeDir = os.homedir();
    const mySpecKitDir = path.join(homeDir, '.my-spec-kit');

    this.configPath = configPath || path.join(mySpecKitDir, 'config.yaml');
    this.profilesPath = path.join(mySpecKitDir, 'profiles');
  }

  /**
   * Load configuration from disk
   */
  async loadConfig(): Promise<SpecKitConfig | null> {
    try {
      if (await fs.pathExists(this.configPath)) {
        const configData = await fs.readFile(this.configPath, 'utf-8');
        const parsedConfig = yaml.parse(configData);

        // Validate configuration
        this.config = SpecKitConfigSchema.parse(parsedConfig);
        return this.config;
      } else {
        // Create default configuration
        this.config = this.createDefaultConfig();
        await this.saveConfig();
        return this.config;
      }
    } catch (error) {
      throw new SpecKitWrapperError(`Failed to load configuration: ${error}`, 'CONFIG_LOAD_ERROR', {
        path: this.configPath,
      });
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): SpecKitConfig | null {
    return this.config;
  }

  /**
   * Get the active configuration file path
   */
  getConfigPath(): string {
    return this.configPath;
  }

  /**
   * Update configuration
   */
  async updateConfig(updates: Partial<SpecKitConfig>): Promise<void> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR', {
        path: this.configPath,
      });
    }

    const merged = merge({}, this.config, updates);

    if (Array.isArray(updates.templates)) {
      merged.templates = updates.templates;
    }
    if (Array.isArray(updates.agents)) {
      merged.agents = updates.agents;
    }
    if (Array.isArray(updates.workflows)) {
      merged.workflows = updates.workflows;
    }

    this.config = SpecKitConfigSchema.parse(merged);

    await this.saveConfig();
  }

  /**
   * Save current configuration to disk
   */
  async saveConfig(): Promise<void> {
    if (!this.config) {
      throw new SpecKitWrapperError('No configuration to save', 'NO_CONFIG_ERROR');
    }

    try {
      await fs.ensureDir(path.dirname(this.configPath));
      const configYaml = yaml.stringify(this.config);
      await fs.writeFile(this.configPath, configYaml, 'utf-8');
    } catch (error) {
      throw new SpecKitWrapperError(`Failed to save configuration: ${error}`, 'CONFIG_SAVE_ERROR', {
        path: this.configPath,
      });
    }
  }

  /**
   * Create a new user profile
   */
  async createProfile(name: string, description?: string): Promise<UserConfigProfile> {
    const profile: UserConfigProfile = {
      id: this.generateId(),
      name,
      description,
      configPath: path.join(this.profilesPath, `${name.toLowerCase().replace(/\s+/g, '-')}.yaml`),
      isDefault: false,
      lastModified: new Date(),
    };

    // Ensure profiles directory exists
    await fs.ensureDir(this.profilesPath);

    // Create profile config file
    const defaultConfig = this.createDefaultConfig();
    defaultConfig.name = name;
    defaultConfig.description = description;

    const profileConfigYaml = yaml.stringify(defaultConfig);
    await fs.writeFile(profile.configPath, profileConfigYaml, 'utf-8');

    // Save profile metadata
    await this.saveProfileMetadata(profile);

    return profile;
  }

  /**
   * List all available profiles
   */
  async listProfiles(): Promise<UserConfigProfile[]> {
    const profiles: UserConfigProfile[] = [];

    try {
      if (await fs.pathExists(this.profilesPath)) {
        const files = await fs.readdir(this.profilesPath);

        for (const file of files) {
          if (file.endsWith('.meta.json')) {
            const metaPath = path.join(this.profilesPath, file);
            const metaData = await fs.readJson(metaPath);
            profiles.push(metaData);
          }
        }
      }
    } catch (error) {
      throw new SpecKitWrapperError(`Failed to list profiles: ${error}`, 'PROFILE_LIST_ERROR');
    }

    return profiles;
  }

  /**
   * Switch to a different profile
   */
  async switchProfile(profileId: string): Promise<void> {
    const profiles = await this.listProfiles();
    const profile = profiles.find((p) => p.id === profileId);

    if (!profile) {
      throw new SpecKitWrapperError(`Profile '${profileId}' not found`, 'PROFILE_NOT_FOUND');
    }

    // Load the profile configuration
    this.configPath = profile.configPath;
    await this.loadConfig();
    this.currentProfile = profileId;
  }

  /**
   * Get current profile information
   */
  async getCurrentProfile(): Promise<UserConfigProfile | null> {
    if (!this.currentProfile) {
      return null;
    }

    const profiles = await this.listProfiles();
    return profiles.find((p) => p.id === this.currentProfile) || null;
  }

  /**
   * Delete a profile
   */
  async deleteProfile(profileId: string): Promise<void> {
    const profiles = await this.listProfiles();
    const profile = profiles.find((p) => p.id === profileId);

    if (!profile) {
      throw new SpecKitWrapperError(`Profile '${profileId}' not found`, 'PROFILE_NOT_FOUND');
    }

    // Remove config file and metadata
    await fs.remove(profile.configPath);
    const metaPath = profile.configPath.replace('.yaml', '.meta.json');
    await fs.remove(metaPath);
  }

  /**
   * Create default configuration
   */
  private createDefaultConfig(): SpecKitConfig {
    return {
      version: '1.0.0',
      name: 'My Spec Kit',
      description: 'Personal spec-kit configuration',
      author: os.userInfo().username,
      templates: [
        {
          id: 'feature-spec',
          name: 'Basic Feature Spec',
          description: 'A basic template for feature specifications',
          category: 'feature',
          templatePath: './templates/feature-spec.md',
          outputFormat: 'markdown',
          variables: [
            {
              name: 'featureName',
              type: 'string',
              description: 'Name of the feature',
              required: true,
            },
            {
              name: 'description',
              type: 'string',
              description: 'Feature description',
              required: true,
            },
            {
              name: 'priority',
              type: 'string',
              description: 'Priority level',
              required: false,
              defaultValue: 'medium',
              validation: {
                enum: ['low', 'medium', 'high', 'critical'],
              },
            },
          ],
        },
      ],
      agents: [
        {
          id: 'github-copilot',
          name: 'GitHub Copilot',
          type: 'github-copilot',
          settings: {},
          enabled: true,
        },
      ],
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
  }

  /**
   * Save profile metadata
   */
  private async saveProfileMetadata(profile: UserConfigProfile): Promise<void> {
    const metaPath = profile.configPath.replace('.yaml', '.meta.json');
    await fs.writeJson(metaPath, profile, { spaces: 2 });
  }

  /**
   * Add or update an AI agent configuration
   */
  async addOrUpdateAgent(agentConfig: import('../types').AgentConfig): Promise<void> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR');
    }

    // Validate agent configuration
    const validatedAgent = AgentConfigSchema.parse(agentConfig);

    // Find existing agent or add new one
    const existingIndex = this.config.agents.findIndex(agent => agent.id === validatedAgent.id);
    
    if (existingIndex >= 0) {
      this.config.agents[existingIndex] = validatedAgent;
    } else {
      this.config.agents.push(validatedAgent);
    }

    await this.saveConfig();
  }

  /**
   * Remove an AI agent configuration
   */
  async removeAgent(agentId: string): Promise<boolean> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR');
    }

    const initialLength = this.config.agents.length;
    this.config.agents = this.config.agents.filter(agent => agent.id !== agentId);
    
    const wasRemoved = this.config.agents.length < initialLength;
    
    if (wasRemoved) {
      await this.saveConfig();
    }
    
    return wasRemoved;
  }

  /**
   * Get AI agent configuration by ID
   */
  getAgent(agentId: string): import('../types').AgentConfig | undefined {
    if (!this.config) {
      return undefined;
    }
    
    return this.config.agents.find(agent => agent.id === agentId);
  }

  /**
   * Get all AI agent configurations
   */
  getAgents(): import('../types').AgentConfig[] {
    return this.config?.agents || [];
  }

  /**
   * Get enabled AI agent configurations
   */
  getEnabledAgents(): import('../types').AgentConfig[] {
    return this.getAgents().filter(agent => agent.enabled);
  }

  /**
   * Set default AI agent
   */
  async setDefaultAgent(agentId: string): Promise<void> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR');
    }

    // Verify agent exists
    const agent = this.getAgent(agentId);
    if (!agent) {
      throw new SpecKitWrapperError(
        `Agent '${agentId}' not found`,
        'AGENT_NOT_FOUND',
        { agentId, availableAgents: this.getAgents().map(a => a.id) }
      );
    }

    if (!agent.enabled) {
      throw new SpecKitWrapperError(
        `Cannot set disabled agent '${agentId}' as default`,
        'AGENT_DISABLED',
        { agentId }
      );
    }

    this.config.settings.defaultAgent = agentId;
    await this.saveConfig();
  }

  /**
   * Get default AI agent ID
   */
  getDefaultAgent(): string | undefined {
    return this.config?.settings.defaultAgent;
  }

  /**
   * Enable or disable an AI agent
   */
  async setAgentEnabled(agentId: string, enabled: boolean): Promise<void> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR');
    }

    const agent = this.config.agents.find(a => a.id === agentId);
    if (!agent) {
      throw new SpecKitWrapperError(
        `Agent '${agentId}' not found`,
        'AGENT_NOT_FOUND',
        { agentId }
      );
    }

    agent.enabled = enabled;

    // If disabling the default agent, clear the default
    if (!enabled && this.config.settings.defaultAgent === agentId) {
      this.config.settings.defaultAgent = undefined;
    }

    await this.saveConfig();
  }

  /**
   * Update AI agent settings
   */
  async updateAgentSettings(agentId: string, settings: Record<string, any>): Promise<void> {
    if (!this.config) {
      await this.loadConfig();
    }

    if (!this.config) {
      throw new SpecKitWrapperError('No configuration loaded', 'NO_CONFIG_ERROR');
    }

    const agent = this.config.agents.find(a => a.id === agentId);
    if (!agent) {
      throw new SpecKitWrapperError(
        `Agent '${agentId}' not found`,
        'AGENT_NOT_FOUND',
        { agentId }
      );
    }

    agent.settings = merge(agent.settings, settings);
    await this.saveConfig();
  }

  /**
   * Validate AI agent configuration
   */
  validateAgentConfig(agentConfig: any): boolean {
    try {
      AgentConfigSchema.parse(agentConfig);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Create a sample Azure OpenAI agent configuration
   */
  createAzureOpenAIAgentConfig(id: string, name: string): import('../types').AgentConfig {
    return {
      id,
      name,
      type: 'azure-openai',
      enabled: false,
      settings: {
        endpoint: 'https://your-resource.openai.azure.com/',
        apiKey: 'YOUR_API_KEY',
        deploymentName: 'gpt-4',
        apiVersion: '2024-02-15-preview',
        maxTokens: 2000,
        temperature: 0.7,
        systemPrompt: 'You are a helpful assistant for creating technical specifications.',
      },
    };
  }

  /**
   * Generate a unique ID
   */
  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}
