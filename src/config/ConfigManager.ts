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
  type: z.enum(['github-copilot', 'openai', 'anthropic', 'custom']),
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
   * Generate a unique ID
   */
  private generateId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
}
