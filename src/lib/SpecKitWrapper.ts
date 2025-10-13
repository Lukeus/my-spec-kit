import * as fs from 'fs-extra';
import * as path from 'path';
import { spawn } from 'child_process';
import * as yaml from 'yaml';
import chalk from 'chalk';
import { randomUUID } from 'crypto';
import {
  DoctorCheckResult,
  ProjectSyncConfigChange,
  ProjectSyncOptions,
  ProjectSyncResult,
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
      const message = error instanceof Error ? error.message : String(error);
      throw new SpecKitWrapperError(
        `Failed to initialize spec-kit wrapper: ${message}`,
        'INIT_ERROR',
        { command: this.specKitPath },
        'Install the specify CLI or set SPEC_KIT_PATH to the executable before rerunning the command.'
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
        throw new SpecKitWrapperError(
          'No configuration found',
          'CONFIG_ERROR',
          undefined,
          'Run my-spec-kit init or project new to create a configuration profile before generating specs.'
        );
      }

      // Find the template
      const template = config.templates.find((t) => t.id === options.templateId);
      if (!template) {
        throw new SpecKitWrapperError(
          `Template '${options.templateId}' not found`,
          'TEMPLATE_NOT_FOUND',
          { templateId: options.templateId },
          'List templates with my-spec-kit config or update the template ID in your command.'
        );
      }

      // Validate required variables
      const missingVars = template.variables
        .filter((v) => v.required && !(v.name in options.variables))
        .map((v) => v.name);

      if (missingVars.length > 0) {
        throw new SpecKitWrapperError(
          `Missing required variables: ${missingVars.join(', ')}`,
          'VALIDATION_ERROR',
          { missing: missingVars },
          'Provide values for required variables or rerun the command with --interactive.'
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
      throw new SpecKitWrapperError(
        'No configuration found',
        'CONFIG_ERROR',
        undefined,
        'Initialize a configuration with my-spec-kit init before managing templates.'
      );
    }

    // Check if template ID already exists
    if (config.templates.some((t) => t.id === template.id)) {
      throw new SpecKitWrapperError(
        `Template with ID '${template.id}' already exists`,
        'DUPLICATE_TEMPLATE',
        { templateId: template.id },
        'Choose a unique template ID or remove the existing template before adding a new one.'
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
      throw new SpecKitWrapperError(
        'No configuration found',
        'CONFIG_ERROR',
        undefined,
        'Load or initialize a configuration profile before removing templates (run my-spec-kit init first).'
      );
    }

    const index = config.templates.findIndex((t) => t.id === templateId);
    if (index === -1) {
      throw new SpecKitWrapperError(
        `Template '${templateId}' not found`,
        'TEMPLATE_NOT_FOUND',
        { templateId },
        'Verify the template ID with my-spec-kit config and try again.'
      );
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
    const fullPath = this.resolveTemplatePath(templatePath);
    if (!(await fs.pathExists(fullPath))) {
      throw new SpecKitWrapperError(
        `Template file not found: ${fullPath}`,
        'TEMPLATE_FILE_NOT_FOUND',
        { templatePath, resolvedPath: fullPath },
        'Ensure the template file exists at the resolved path or update the template configuration.'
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
    const uniqueSuffix = randomUUID().split('-')[0];
    const sanitizedName =
      template.name
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'spec';

    return path.join(outputDir, `${sanitizedName}-${timestamp}-${uniqueSuffix}${extension}`);
  }

  /**
   * Ensure project directories and configuration are aligned without touching non-spec assets.
   */
  async synchronizeProject(
    projectRoot: string,
    options: ProjectSyncOptions = {}
  ): Promise<ProjectSyncResult> {
    const dryRun = options.dryRun ?? false;
    const expectedDirs = [
      path.join(projectRoot, '.specify'),
      path.join(projectRoot, '.specify', 'memory'),
      path.join(projectRoot, 'specs'),
    ];

    const existing: string[] = [];
    const created: string[] = [];
    const pending: string[] = [];

    for (const target of expectedDirs) {
      if (await fs.pathExists(target)) {
        existing.push(target);
        continue;
      }

      if (dryRun) {
        pending.push(target);
      } else {
        await fs.ensureDir(target);
        created.push(target);
      }
    }

    let configChange: ProjectSyncConfigChange = 'none';
    const config = this.configManager.getConfig();

    if (config && config.settings.outputDirectory !== './specs') {
      configChange = dryRun ? 'would-update' : 'updated';

      if (!dryRun) {
        await this.configManager.updateConfig({
          settings: {
            ...config.settings,
            outputDirectory: './specs',
          },
        });
      }
    }

    const toRelative = (value: string) => {
      const relative = path.relative(projectRoot, value);
      return relative === '' ? '.' : relative.replace(/\\/g, '/');
    };

    return {
      dryRun,
      existing: existing.map(toRelative),
      created: created.map(toRelative),
      pending: pending.map(toRelative),
      configChange,
    };
  }

  /**
   * Run lightweight diagnostics against the current configuration and templates.
   */
  async runDiagnostics(): Promise<DoctorCheckResult[]> {
    const checks: DoctorCheckResult[] = [];
    const configPath = this.configManager.getConfigPath();

    let config = this.configManager.getConfig();

    if (!config) {
      try {
        await this.configManager.loadConfig();
        config = this.configManager.getConfig();
      } catch (error) {
        checks.push({
          id: 'config-load',
          name: 'Load configuration',
          category: 'configuration',
          status: 'fail',
          message: `Unable to load configuration: ${error instanceof Error ? error.message : String(error)}`,
          remediation: 'Run my-spec-kit init or verify the active profile configuration path.',
          context: { configPath },
        });
        return checks;
      }
    }

    if (!config) {
      checks.push({
        id: 'config-missing',
        name: 'Configuration present',
        category: 'configuration',
        status: 'fail',
        message: `No configuration found at '${configPath}'.`,
        remediation: 'Create a new profile with my-spec-kit project new or set MY_SPEC_KIT_CONFIG.',
        context: { configPath },
      });
      return checks;
    }

    checks.push({
      id: 'config-present',
      name: 'Configuration present',
      category: 'configuration',
      status: 'pass',
      message: `Loaded '${config.name}' from ${configPath}.`,
      context: { configPath, profileName: config.name },
    });

    const outputDir = config.settings.outputDirectory || './specs';
    const configDir = path.dirname(configPath);
    const resolvedOutput = path.isAbsolute(outputDir)
      ? outputDir
      : path.resolve(configDir, outputDir);

    const outputExists = await fs.pathExists(resolvedOutput);

    if (outputExists) {
      checks.push({
        id: 'output-directory',
        name: 'Output directory',
        category: 'output',
        status: 'pass',
        message: `Output directory exists at ${resolvedOutput}.`,
        context: { outputDir: outputDir, resolvedPath: resolvedOutput },
      });
    } else {
      checks.push({
        id: 'output-directory',
        name: 'Output directory',
        category: 'output',
        status: 'warn',
        message: `Configured output directory '${outputDir}' does not exist yet.`,
        remediation: 'Run my-spec-kit project extend to scaffold missing directories.',
        context: { outputDir: outputDir, resolvedPath: resolvedOutput },
      });
    }

    for (const template of config.templates) {
      const resolvedPath = this.resolveTemplatePath(template.templatePath);
      const templateId = template.id;
      const templateExists = await fs.pathExists(resolvedPath);
      const relativePath = path.relative(process.cwd(), resolvedPath) || resolvedPath;

      if (templateExists) {
        checks.push({
          id: `template:${templateId}`,
          name: `Template '${templateId}'`,
          category: 'template',
          status: 'pass',
          message: `Template path resolved successfully (${relativePath}).`,
          context: {
            templateId,
            templatePath: template.templatePath,
            resolvedPath,
          },
        });
      } else {
        checks.push({
          id: `template:${templateId}`,
          name: `Template '${templateId}'`,
          category: 'template',
          status: 'fail',
          message: `Template file missing at ${resolvedPath}.`,
          remediation: `Ensure the templatePath for '${templateId}' points to an existing file.`,
          context: {
            templateId,
            templatePath: template.templatePath,
            resolvedPath,
          },
        });
      }
    }

    return checks;
  }

  /**
   * Resolve template paths relative to the configuration directory when not absolute.
   */
  private resolveTemplatePath(templatePath: string): string {
    if (path.isAbsolute(templatePath)) {
      return templatePath;
    }

    const configPath = this.configManager.getConfigPath();
    const configDir = path.dirname(configPath);

    return path.resolve(configDir, templatePath);
  }
}
