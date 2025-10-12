import * as fs from 'fs-extra';
import * as path from 'path';
import { spawn } from 'child_process';
import chalk from 'chalk';
import { ConfigManager } from '../config/ConfigManager';
import { SpecKitWrapperError } from '../types';

export interface ValidationResult {
  success: boolean;
  messages: string[];
}

type ValidationCheck = () => Promise<void>;

export interface DefaultCheckOptions {
  skipGitCheck?: boolean;
}

export interface EnvironmentCheckDescriptor {
  id: string;
  name: string;
  description: string;
  remediation: string;
  run: ValidationCheck;
}

export interface EnvironmentValidatorOptions {
  specKitCommand?: string;
  runCommand?: (command: string, args: string[]) => Promise<void>;
  ensureWritable?: (dir: string) => Promise<void>;
}

/**
 * Validates required tooling and filesystem access prior to running mutating CLI commands.
 */
export class EnvironmentValidator {
  private readonly checks: ValidationCheck[] = [];
  private lastError: SpecKitWrapperError | null = null;
  private readonly specKitCommand: string;

  constructor(
    private readonly configManager: ConfigManager,
    private readonly options: EnvironmentValidatorOptions = {}
  ) {
    this.specKitCommand =
      options.specKitCommand || process.env.SPEC_KIT_PATH || 'specify';
  }

  register(check: ValidationCheck): void {
    this.checks.push(check);
  }

  registerDefaultChecks(options?: DefaultCheckOptions): void {
    for (const descriptor of this.getDefaultCheckDescriptors(options)) {
      this.register(descriptor.run);
    }
  }

  getDefaultCheckDescriptors(options: DefaultCheckOptions = {}): EnvironmentCheckDescriptor[] {
    const descriptors: EnvironmentCheckDescriptor[] = [
      {
        id: 'specify-cli',
        name: 'Spec Kit CLI availability',
        description: 'Spec Kit CLI is installed and accessible via PATH or SPEC_KIT_PATH.',
        remediation: 'Install the specify CLI or point SPEC_KIT_PATH to the executable.',
        run: () => this.ensureSpecKitAvailable(),
      },
      {
        id: 'config-writable',
        name: 'Configuration directory writable',
        description: 'Active configuration directory allows write access.',
        remediation: 'Update directory permissions or choose a writable config path.',
        run: () => this.ensureConfigWritable(),
      },
    ];

    if (!options.skipGitCheck) {
      descriptors.splice(1, 0, {
        id: 'git-repository',
        name: 'Git repository detected',
        description: 'Current directory is inside a git repository.',
        remediation: 'Run "git init" or execute the command inside an existing repository.',
        run: () => this.ensureGitRepository(),
      });
    }

    return descriptors;
  }

  async validate(): Promise<ValidationResult> {
    const messages: string[] = [];
    this.lastError = null;

    for (const check of this.checks) {
      try {
        await check();
      } catch (error) {
        const message = error instanceof SpecKitWrapperError ? error.message : String(error);
        if (error instanceof SpecKitWrapperError) {
          this.lastError = error;
        }
        messages.push(chalk.red(message));
        return { success: false, messages };
      }
    }

    messages.push(chalk.green('✅ Environment validation passed'));
    return { success: true, messages };
  }

  async validateOrThrow(): Promise<void> {
    const result = await this.validate();

    if (!result.success) {
      const error = this.lastError ?? EnvironmentValidator.failure('Environment validation failed');
      this.lastError = null;
      throw error;
    }
    this.lastError = null;
  }

  private async ensureSpecKitAvailable(): Promise<void> {
    try {
      await this.runCommand(this.specKitCommand, ['--version']);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new SpecKitWrapperError(
        `Spec Kit CLI not available. Install or expose it via SPEC_KIT_PATH. (${detail})`,
        'ENV_SPECIFY_MISSING',
        { command: this.specKitCommand }
      );
    }
  }

  private async ensureGitRepository(): Promise<void> {
    try {
      await this.runCommand('git', ['rev-parse', '--is-inside-work-tree']);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new SpecKitWrapperError(
        'Git repository not detected. Run "git init" or provide a repository before continuing.',
        'ENV_GIT_MISSING',
        { detail }
      );
    }
  }

  private async ensureConfigWritable(): Promise<void> {
    const configPath = this.configManager.getConfigPath();
    const configDir = path.dirname(configPath);

    try {
      if (this.options.ensureWritable) {
        await this.options.ensureWritable(configDir);
        return;
      }

      await fs.ensureDir(configDir);
      await fs.access(configDir, fs.constants.W_OK);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new SpecKitWrapperError(
        `Configuration directory is not writable: ${configDir}`,
        'ENV_CONFIG_UNWRITABLE',
        { configDir, detail }
      );
    }
  }

  private async runCommand(command: string, args: string[]): Promise<void> {
    if (this.options.runCommand) {
      await this.options.runCommand(command, args);
      return;
    }

    await new Promise<void>((resolve, reject) => {
      const child = spawn(command, args, { stdio: 'ignore' });
      let capturedError: Error | null = null;

      child.on('error', (error) => {
        capturedError = error;
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            capturedError ||
              new Error(`Command "${command}" exited with code ${code}`)
          );
        }
      });
    });
  }

  static failure(message: string, context?: Record<string, unknown>): SpecKitWrapperError {
    return new SpecKitWrapperError(message, 'ENV_VALIDATION_ERROR', context);
  }
}
