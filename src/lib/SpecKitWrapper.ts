import * as fs from 'fs-extra';
import * as path from 'path';
import { spawn } from 'child_process';
import * as yaml from 'yaml';
import chalk from 'chalk';
import {
  SpecGenerationOptions,
  SpecGenerationResult,
  SpecKitWrapperError,
  SpecTemplate,
} from '../types';
import { ConfigManager } from '../config/ConfigManager';

/**
 * SpecKitWrapper - Core wrapper class for GitHub's spec-kit toolkit
 * Provides a TypeScript interface to interact with spec-kit functionality
 */
export class SpecKitWrapper {
  private configManager: ConfigManager;
  private specKitPath: string;
  private initialized = false;

  constructor(configManager: ConfigManager) {
    this.configManager = configManager;
    this.specKitPath = process.env.SPEC_KIT_PATH || 'specify';
  }

  /**
   * Initialize the wrapper and verify spec-kit availability
   */
  async initialize(): Promise<void> {
    try {
      // Check if spec-kit CLI is available
      await this.executeCommand('--version');
      this.initialized = true;
      console.log(chalk.green('✓ Spec-kit wrapper initialized successfully'));
    } catch (error) {
      throw new SpecKitWrapperError(
        `Failed to initialize spec-kit wrapper: ${error}`,
        'INIT_ERROR'
      );
    }
  }

  /**
   * Generate a specification using the specified template and variables
   */
  async generateSpec(options: SpecGenerationOptions): Promise<SpecGenerationResult> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      const config = this.configManager.getConfig();
      if (!config) {
        throw new SpecKitWrapperError('No configuration found', 'CONFIG_ERROR');
      }

      // Find the template
      const template = config.templates.find((t) => t.id === options.templateId);
      if (!template) {
        throw new SpecKitWrapperError(
          `Template '${options.templateId}' not found`,
          'TEMPLATE_NOT_FOUND'
        );
      }

      // Validate required variables
      const missingVars = template.variables
        .filter((v) => v.required && !(v.name in options.variables))
        .map((v) => v.name);

      if (missingVars.length > 0) {
        throw new SpecKitWrapperError(
          `Missing required variables: ${missingVars.join(', ')}`,
          'VALIDATION_ERROR'
        );
      }

      // Prepare output path
      const outputPath = options.outputPath || this.generateOutputPath(template);

      // Execute spec generation
      const result = await this.executeSpecGeneration(template, options.variables, outputPath);

      return {
        success: true,
        outputPath,
        content: result,
        errors: [],
        warnings: [],
      };
    } catch (error) {
      return {
        success: false,
        errors: [error instanceof Error ? error.message : String(error)],
        warnings: [],
      };
    }
  }

  /**
   * List all available templates
   */
  async listTemplates(): Promise<SpecTemplate[]> {
    const config = this.configManager.getConfig();
    return config?.templates || [];
  }

  /**
   * Add a new template to the configuration
   */
  async addTemplate(template: SpecTemplate): Promise<void> {
    const config = this.configManager.getConfig();
    if (!config) {
      throw new SpecKitWrapperError('No configuration found', 'CONFIG_ERROR');
    }

    // Check if template ID already exists
    if (config.templates.some((t) => t.id === template.id)) {
      throw new SpecKitWrapperError(
        `Template with ID '${template.id}' already exists`,
        'DUPLICATE_TEMPLATE'
      );
    }

    config.templates.push(template);
    await this.configManager.updateConfig(config);
  }

  /**
   * Remove a template from the configuration
   */
  async removeTemplate(templateId: string): Promise<void> {
    const config = this.configManager.getConfig();
    if (!config) {
      throw new SpecKitWrapperError('No configuration found', 'CONFIG_ERROR');
    }

    const index = config.templates.findIndex((t) => t.id === templateId);
    if (index === -1) {
      throw new SpecKitWrapperError(`Template '${templateId}' not found`, 'TEMPLATE_NOT_FOUND');
    }

    config.templates.splice(index, 1);
    await this.configManager.updateConfig(config);
  }

  /**
   * Reload configuration from disk
   */
  async reloadConfig(): Promise<void> {
    await this.configManager.loadConfig();
  }

  /**
   * Execute a spec-kit command
   */
  private async executeCommand(command: string, args: string[] = []): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.specKitPath, [command, ...args], {
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`Command failed with code ${code}: ${stderr}`));
        }
      });

      child.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Execute spec generation with template and variables
   */
  private async executeSpecGeneration(
    template: SpecTemplate,
    variables: Record<string, any>,
    outputPath: string
  ): Promise<string> {
    // Create a temporary variables file
    const tempVarsFile = path.join(process.cwd(), '.my-spec-kit-vars.yaml');
    await fs.writeFile(tempVarsFile, yaml.stringify(variables));

    try {
      // Ensure output directory exists
      await fs.ensureDir(path.dirname(outputPath));

      // For now, we'll simulate spec-kit interaction by processing templates directly
      // In a real implementation, this would call the actual spec-kit CLI
      const templateContent = await this.loadTemplate(template.templatePath);
      const processedContent = this.processTemplate(templateContent, variables);

      // Write the output
      await fs.writeFile(outputPath, processedContent);

      return processedContent;
    } finally {
      // Clean up temporary file
      if (await fs.pathExists(tempVarsFile)) {
        await fs.remove(tempVarsFile);
      }
    }
  }

  /**
   * Load template content from file
   */
  private async loadTemplate(templatePath: string): Promise<string> {
    const fullPath = path.resolve(templatePath);
    if (!(await fs.pathExists(fullPath))) {
      throw new SpecKitWrapperError(
        `Template file not found: ${fullPath}`,
        'TEMPLATE_FILE_NOT_FOUND'
      );
    }
    return fs.readFile(fullPath, 'utf-8');
  }

  /**
   * Process template with variables (simple variable substitution)
   */
  private processTemplate(template: string, variables: Record<string, any>): string {
    let processed = template;

    // Simple variable substitution - replace {{variable}} with actual values
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
      processed = processed.replace(regex, String(value));
    });

    return processed;
  }

  /**
   * Generate output path based on template and current timestamp
   */
  private generateOutputPath(template: SpecTemplate): string {
    const config = this.configManager.getConfig();
    const outputDir = config?.settings.outputDirectory || './output';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const extension = template.outputFormat === 'markdown' ? '.md' : `.${template.outputFormat}`;

    return path.join(outputDir, `${template.name}-${timestamp}${extension}`);
  }
}
