import { SpecKitWrapper } from './lib/SpecKitWrapper';
import { ConfigManager } from './config/ConfigManager';
import { SpecKitConfig } from './types';

/**
 * Main entry point for the My Spec Kit application
 * Provides a programmatic interface to the spec-kit wrapper
 */

export class MySpecKit {
  private wrapper: SpecKitWrapper;
  private configManager: ConfigManager;

  constructor(configPath?: string) {
    this.configManager = new ConfigManager(configPath);
    this.wrapper = new SpecKitWrapper(this.configManager);
  }

  /**
   * Initialize the spec kit with a configuration
   */
  async initialize(config?: Partial<SpecKitConfig>): Promise<void> {
    if (config) {
      await this.configManager.updateConfig(config);
    }
    await this.wrapper.initialize();
  }

  /**
   * Generate a specification using a template
   */
  async generateSpec(templateId: string, variables: Record<string, any>, outputPath?: string) {
    return this.wrapper.generateSpec({
      templateId,
      variables,
      outputPath,
      validate: true,
    });
  }

  /**
   * List available templates
   */
  async listTemplates() {
    return this.wrapper.listTemplates();
  }

  /**
   * Add a new template
   */
  async addTemplate(template: any) {
    return this.wrapper.addTemplate(template);
  }

  /**
   * Get current configuration
   */
  getConfig(): SpecKitConfig | null {
    return this.configManager.getConfig();
  }

  /**
   * Update configuration
   */
  async updateConfig(config: Partial<SpecKitConfig>): Promise<void> {
    await this.configManager.updateConfig(config);
    await this.wrapper.reloadConfig();
  }

  /**
   * Create a new user profile
   */
  async createProfile(name: string, description?: string) {
    return this.configManager.createProfile(name, description);
  }

  /**
   * List user profiles
   */
  async listProfiles() {
    return this.configManager.listProfiles();
  }

  /**
   * Switch to a different profile
   */
  async switchProfile(profileId: string) {
    await this.configManager.switchProfile(profileId);
    await this.wrapper.reloadConfig();
  }
}

// Export the main class and types
export * from './types';
export { SpecKitWrapper } from './lib/SpecKitWrapper';
export { ConfigManager } from './config/ConfigManager';

// Default export for convenience
export default MySpecKit;
