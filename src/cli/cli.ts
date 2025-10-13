#!/usr/bin/env node

import * as fs from 'fs-extra';
import * as os from 'os';
import * as path from 'path';
import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { performance } from 'node:perf_hooks';
import { MySpecKit } from '../index';
import {
  AIGenerationRequest,
  AgentConfig,
  DoctorCheckResult,
  DoctorReport,
  ProjectSyncResult,
  SpecKitConfig,
  SpecKitWrapperError,
  SpecTemplate,
} from '../types';
import { EnvironmentValidator } from '../lib/EnvironmentValidator';
import { AIAgentManager } from '../lib/AIAgentManager';
import { PromptEngine } from '../lib/PromptEngine';

const program = new Command();
const specKit = new MySpecKit();

type Logger = Pick<typeof console, 'log' | 'warn' | 'error'>;

type CompletionStatus = 'success' | 'failure';

async function recordMetric(
  event: string,
  durationMs: number,
  logger: Logger,
  context: Record<string, unknown> = {}
): Promise<void> {
  const metricsPath = process.env.MY_SPEC_KIT_METRICS_PATH;
  if (!metricsPath) {
    return;
  }

  const payload = {
    event,
    durationMs: Number(durationMs.toFixed(2)),
    timestamp: new Date().toISOString(),
    ...context,
  };

  try {
    await fs.ensureFile(metricsPath);
    await fs.appendFile(metricsPath, `${JSON.stringify(payload)}${os.EOL}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.warn?.(chalk.yellow(`⚠️ Unable to record metrics at ${metricsPath}: ${message}`));
  }
}

async function finalizeCommandMetrics(
  event: string,
  startTime: number,
  logger: Logger,
  context: Record<string, unknown> = {},
  status: CompletionStatus = 'success'
): Promise<void> {
  const durationMs = performance.now() - startTime;
  const seconds = (durationMs / 1000).toFixed(2);

  if (status === 'success') {
    logger.log(chalk.gray(`⏱ Completed in ${seconds}s`));
  } else {
    const warning = `⏱ Aborted after ${seconds}s`;
    if (typeof logger.warn === 'function') {
      logger.warn(chalk.yellow(warning));
    } else {
      logger.log(chalk.yellow(warning));
    }
  }

  await recordMetric(event, durationMs, logger, { ...context, status });
}

function logSuggestion(logger: Logger, message: string): void {
  logger.error?.(chalk.yellow(`💡 ${message}`));
}

interface ProjectNewOptions {
  profile?: string;
  description?: string;
  here?: boolean;
  force?: boolean;
}

interface ProjectNewContext {
  specKit?: MySpecKit;
  validator?: Pick<EnvironmentValidator, 'registerDefaultChecks' | 'validateOrThrow'>;
  filesystem?: typeof fs;
  cwd?: string;
  logger?: Logger;
}

interface ProjectExtendOptions {
  dryRun?: boolean;
  noGitCheck?: boolean;
}

interface ProjectExtendContext {
  specKit?: MySpecKit;
  validator?: Pick<EnvironmentValidator, 'registerDefaultChecks' | 'validateOrThrow'>;
  cwd?: string;
  logger?: Logger;
}

interface DoctorOptions {
  json?: boolean;
}

interface DoctorContext {
  specKit?: MySpecKit;
  validator?: Pick<EnvironmentValidator, 'getDefaultCheckDescriptors'>;
  logger?: Logger;
  now?: () => Date;
}

export async function handleProjectNew(
  projectName: string | undefined,
  options: ProjectNewOptions,
  context: ProjectNewContext = {}
): Promise<void> {
  const startTime = performance.now();
  const fsImpl = context.filesystem ?? fs;
  const cwd = context.cwd ?? process.cwd();
  const specKitInstance = context.specKit ?? specKit;
  const validatorInstance =
    context.validator ?? new EnvironmentValidator(specKitInstance.getConfigManager());
  const logger = context.logger ?? console;
  let status: CompletionStatus = 'success';
  const metricContext: Record<string, unknown> = {
    descriptionProvided: Boolean(options.description),
  };

  try {
    validatorInstance.registerDefaultChecks();
    await validatorInstance.validateOrThrow();

    const resolvedName = options.here ? '.' : projectName || (await promptForProjectName());
    const targetDir = options.here ? cwd : path.resolve(cwd, resolvedName);

    await prepareProjectDirectory(targetDir, options.force, fsImpl, logger);
    await fsImpl.ensureDir(path.join(targetDir, 'specs'));
    await fsImpl.ensureDir(path.join(targetDir, '.specify'));

    const projectLabel = resolvedName === '.' ? path.basename(targetDir) : resolvedName;
    const profileName = options.profile || projectLabel;
    metricContext.projectLabel = projectLabel;
    metricContext.profileName = profileName;

    await specKitInstance.initialize();

    const profiles = await specKitInstance.listProfiles();
    let profile = profiles.find((p) => p.name === profileName);

    if (!profile) {
      profile = await specKitInstance.createProfile(profileName, options.description);
      metricContext.profileCreated = true;
      logger.log(chalk.green(`🆕 Created profile '${profileName}'`));
    }

    if (!profile) {
      throw new SpecKitWrapperError('Failed to create or load profile', 'PROFILE_INIT_ERROR', {
        profileName,
      });
    }

    await specKitInstance.switchProfile(profile.id);

    const currentConfig = specKitInstance.getConfig();
    const configUpdates: Partial<SpecKitConfig> = {
      name: projectLabel,
    };

    if (options.description) {
      configUpdates.description = options.description;
    }

    if (currentConfig) {
      configUpdates.settings = {
        ...currentConfig.settings,
        outputDirectory: './specs',
      };
    }

    await specKitInstance.updateConfig(configUpdates);

    logger.log(chalk.blue(`🌱 Preparing new Spec Kit project: ${projectLabel}`));
    logger.log(chalk.gray(`Profile: ${profileName}`));
    if (options.description) {
      logger.log(chalk.gray(`Description: ${options.description}`));
    }
    logger.log(chalk.green('✅ Spec Kit project initialized successfully!'));
    logger.log(chalk.gray('Next steps:'));
    logger.log(chalk.gray('  • Run /speckit.specify to create your first spec.'));
    logger.log(chalk.gray('  • Use /speckit.plan to capture your implementation plan.'));
  } catch (error) {
    status = 'failure';
    throw error;
  } finally {
    await finalizeCommandMetrics('project-new', startTime, logger, metricContext, status);
  }
}

export async function handleProjectExtend(
  options: ProjectExtendOptions,
  context: ProjectExtendContext = {}
): Promise<void> {
  const startTime = performance.now();
  const specKitInstance = context.specKit ?? specKit;
  const validatorInstance =
    context.validator ?? new EnvironmentValidator(specKitInstance.getConfigManager());
  const logger = context.logger ?? console;
  const projectRoot = context.cwd ?? process.cwd();
  const projectLabel = path.basename(projectRoot);
  const dryRun = Boolean(options.dryRun);
  const skipGitCheck = Boolean(options.noGitCheck);
  let status: CompletionStatus = 'success';
  let result: ProjectSyncResult | undefined;
  const metricContext: Record<string, unknown> = {
    dryRun,
    skipGitCheck,
    projectLabel,
  };

  try {
    if (skipGitCheck) {
      validatorInstance.registerDefaultChecks({ skipGitCheck: true });
      logger.warn?.(
        chalk.yellow(
          '⚠️ Skipping git repository validation. Re-run without --no-git-check once git is initialized to avoid drift.'
        )
      );
    } else {
      validatorInstance.registerDefaultChecks();
    }

    await validatorInstance.validateOrThrow();

    logger.log(
      chalk.blue(
        dryRun
          ? `🔍 Analyzing Spec Kit assets in '${projectLabel}' (dry run)`
          : `🛠️ Synchronizing Spec Kit assets in '${projectLabel}'`
      )
    );

    result = await specKitInstance.synchronizeProject(projectRoot, { dryRun });

    if (result.existing.length > 0) {
      logger.log(
        chalk.gray(
          `Already present:
  • ${result.existing.join('\n  • ')}`
        )
      );
    }

    if (dryRun && result.pending.length > 0) {
      logger.log(
        chalk.yellow(
          `Missing artifacts:
  • ${result.pending.join('\n  • ')}`
        )
      );
    }

    if (!dryRun && result.created.length > 0) {
      logger.log(
        chalk.green(
          `Created:
  • ${result.created.join('\n  • ')}`
        )
      );
    }

    switch (result.configChange) {
      case 'updated':
        logger.log(chalk.green('Configuration updated to use ./specs as output directory.'));
        break;
      case 'would-update':
        logger.log(
          chalk.yellow(
            'Configuration would be updated to use ./specs as output directory (dry run).'
          )
        );
        break;
      default:
        logger.log(chalk.gray('Configuration output directory already points to ./specs.'));
    }

    if (dryRun) {
      if (result.pending.length === 0 && result.configChange === 'none') {
        logger.log(chalk.green('✅ Repository already meets Spec Kit requirements.'));
      } else {
        logger.log(chalk.blue('ℹ️ Re-run without --dry-run to scaffold missing assets safely.'));
      }
      return;
    }

    logger.log(chalk.green('✅ Spec Kit assets synchronized successfully!'));
    logger.log(chalk.gray('Next steps:'));
    logger.log(chalk.gray('  • Run /speckit.analyze to confirm spec alignment.'));
    logger.log(chalk.gray('  • Use /speckit.plan or /speckit.specify for upcoming work.'));
  } catch (error) {
    status = 'failure';
    throw error;
  } finally {
    if (result) {
      metricContext.existingCount = result.existing.length;
      metricContext.pendingCount = result.pending.length;
      metricContext.createdCount = result.created.length;
      metricContext.configChange = result.configChange;
    }
    await finalizeCommandMetrics('project-extend', startTime, logger, metricContext, status);
  }
}

export async function handleDoctor(
  options: DoctorOptions,
  context: DoctorContext = {}
): Promise<void> {
  const specKitInstance = context.specKit ?? specKit;
  const validatorInstance =
    context.validator ?? new EnvironmentValidator(specKitInstance.getConfigManager());
  const logger = context.logger ?? console;
  const now = (context.now ?? (() => new Date()))();

  const checks: DoctorCheckResult[] = [];

  for (const descriptor of validatorInstance.getDefaultCheckDescriptors()) {
    try {
      await descriptor.run();
      checks.push({
        id: `env:${descriptor.id}`,
        name: descriptor.name,
        category: 'environment',
        status: 'pass',
        message: descriptor.description,
      });
    } catch (error) {
      const specError = error instanceof SpecKitWrapperError ? error : undefined;
      const message = specError ? specError.message : String(error);
      const remediation = specError?.remediation ?? descriptor.remediation;

      checks.push({
        id: `env:${descriptor.id}`,
        name: descriptor.name,
        category: 'environment',
        status: 'fail',
        message,
        remediation,
        context: specError?.context,
      });
    }
  }

  try {
    const specChecks = await specKitInstance.runDiagnostics();
    checks.push(...specChecks);
  } catch (error) {
    const specError = error instanceof SpecKitWrapperError ? error : undefined;
    checks.push({
      id: 'spec-kit-diagnostics',
      name: 'Spec Kit diagnostics',
      category: 'configuration',
      status: 'fail',
      message: specError ? specError.message : `Failed to run diagnostics: ${String(error)}`,
      remediation:
        specError?.remediation ?? 'Verify configuration and templates, then re-run my-spec-kit doctor.',
      context: specError?.context,
    });
  }

  const summary = checks.reduce(
    (acc, check) => {
      acc.total += 1;
      if (check.status === 'pass') {
        acc.passed += 1;
      } else if (check.status === 'warn') {
        acc.warnings += 1;
      } else {
        acc.failed += 1;
      }
      return acc;
    },
    { total: 0, passed: 0, failed: 0, warnings: 0 }
  );

  const report: DoctorReport = {
    generatedAt: now.toISOString(),
    summary,
    checks,
  };

  if (options.json) {
    logger.log(JSON.stringify(report, null, 2));
    return;
  }

  logger.log(chalk.blue(`🩺 My Spec Kit Diagnostics`));
  logger.log(chalk.gray(`Generated at ${report.generatedAt}`));
  logger.log(
    chalk.gray(
      `Summary: ${summary.passed} passing, ${summary.warnings} warnings, ${summary.failed} failing`
    )
  );

  const categoryOrder: Array<DoctorCheckResult['category']> = [
    'environment',
    'configuration',
    'output',
    'template',
    'profile',
  ];

  const statusIcon = (status: DoctorCheckResult['status']) => {
    switch (status) {
      case 'pass':
        return chalk.green('✔');
      case 'warn':
        return chalk.yellow('⚠');
      case 'fail':
      default:
        return chalk.red('✖');
    }
  };

  for (const category of categoryOrder) {
    const categoryChecks = checks.filter((check) => check.category === category);
    if (categoryChecks.length === 0) {
      continue;
    }

    logger.log('');
    logger.log(chalk.cyan.bold(category.toUpperCase()));

    for (const check of categoryChecks) {
      logger.log(`${statusIcon(check.status)} ${chalk.white(check.name)} — ${check.message}`);
      if (check.remediation) {
        logger.log(chalk.gray(`    ↳ ${check.remediation}`));
      }
    }
  }

  logger.log('');
  if (summary.failed === 0) {
    logger.log(chalk.green('✅ No blocking issues detected.')); 
  } else {
    logger.warn?.(chalk.red('❌ Blocking issues detected. Address failures above and re-run doctor.'));
  }
}

program
  .name('my-spec-kit')
  .description('Personal wrapper for GitHub spec-kit toolkit')
  .version('1.0.0');

// Initialize command
program
  .command('init')
  .description('Initialize a new spec-kit configuration')
  .option('-n, --name <name>', 'Configuration name')
  .option('-d, --description <description>', 'Configuration description')
  .action(async (options) => {
    try {
      console.log(chalk.blue('🌱 Initializing My Spec Kit…'));

      const name = options.name || (await promptForName());
      const description = options.description || (await promptForDescription());

      await specKit.initialize({
        name,
        description,
      });

      console.log(chalk.green('✅ Ready to generate specs!'));
      console.log(chalk.gray(`Configuration stored as '${name}'.`));
      console.log(chalk.gray('Next: run /speckit.specify to create your first artifact.'));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(chalk.red('❌ Initialization failed:'), message);
      if (!(error instanceof SpecKitWrapperError) || !error.remediation) {
        logSuggestion(console, 'Run my-spec-kit doctor --json to confirm prerequisites before retrying.');
      }
      process.exit(1);
    }
  });

// Generate command
program
  .command('generate <template-id>')
  .alias('gen')
  .description('Generate a specification using a template')
  .option('-o, --output <path>', 'Output file path')
  .option('-i, --interactive', 'Interactive mode for variable input')
  .action(async (templateId, options) => {
    try {
      console.log(chalk.blue(`📝 Generating spec with '${templateId}'…`));

      await specKit.initialize();
      const templates = await specKit.listTemplates();
      const template = templates.find((t) => t.id === templateId);

      if (!template) {
        console.error(chalk.red(`❌ Template '${templateId}' not found.`));
        console.log(chalk.yellow('Try one of these templates instead:'));
        templates.forEach((t) => {
          console.log(chalk.gray(`  • ${t.id} (${t.name})`));
        });
        logSuggestion(
          console,
          'Verify your active profile with my-spec-kit config and confirm template IDs before retrying.'
        );
        process.exit(1);
      }

      let variables: Record<string, any> = {};

      if (options.interactive) {
        variables = await promptForVariables(template);
      } else {
        // Use default values for non-interactive mode
        variables = getDefaultVariables(template);
      }

      const result = await specKit.generateSpec(templateId, variables, options.output);

      if (result.success) {
        console.log(chalk.green('✅ Spec ready to review!'));
        console.log(chalk.gray(`Saved to ${result.outputPath}`));
        console.log(chalk.gray('Next: run /speckit.analyze to validate the plan.'));
      } else {
        console.error(chalk.red('❌ Spec generation failed.'));
        result.errors?.forEach((error) => {
          console.error(chalk.red(`  • ${error}`));
        });
        logSuggestion(
          console,
          'Run my-spec-kit doctor --json to diagnose configuration or template issues before retrying.'
        );
        process.exit(1);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(chalk.red('❌ Unexpected error while generating specification:'), message);
      logSuggestion(
        console,
        'Run my-spec-kit doctor --json to capture diagnostics and attach them to your support request.'
      );
      process.exit(1);
    }
  });

const projectCommand = program
  .command('project')
  .description('Manage Spec Kit project scaffolding');

projectCommand
  .command('new [project-name]')
  .description('Scaffold a new Spec Kit workspace in a fresh or current directory')
  .option('-p, --profile <name>', 'Profile name to create and activate')
  .option('-d, --description <text>', 'Profile description')
  .option('--here', 'Initialize in the current directory')
  .option('-f, --force', 'Allow initialization when directory is not empty without confirmation')
  .action(async (projectName: string | undefined, options: ProjectNewOptions) => {
    try {
      await handleProjectNew(projectName, options);
    } catch (error) {
      const message = error instanceof SpecKitWrapperError ? error.message : String(error);
      console.error(chalk.red('❌ Project initialization failed:'), message);
      if (error instanceof SpecKitWrapperError && error.remediation) {
        console.error(chalk.yellow(`💡 ${error.remediation}`));
      } else {
        logSuggestion(
          console,
          'Run my-spec-kit doctor --json to confirm prerequisites before retrying.'
        );
      }
      process.exit(1);
    }
  });

projectCommand
  .command('extend')
  .description('Analyze current repository and scaffold missing Spec Kit assets')
  .option('--dry-run', 'Report required changes without writing to disk')
  .option('--no-git-check', 'Skip git repository validation (use only with backups)')
  .action(async (options: ProjectExtendOptions) => {
    try {
      await handleProjectExtend(options);
    } catch (error) {
      const message = error instanceof SpecKitWrapperError ? error.message : String(error);
      console.error(chalk.red('❌ Project extend failed:'), message);
      if (error instanceof SpecKitWrapperError && error.remediation) {
        console.error(chalk.yellow(`💡 ${error.remediation}`));
      } else {
        logSuggestion(
          console,
          'Run my-spec-kit doctor --json to verify environment prerequisites and retry.'
        );
      }
      process.exit(1);
    }
  });

// Config command
program
  .command('config')
  .description('Show current configuration')
  .action(async () => {
    try {
      await specKit.initialize();
      const config = specKit.getConfig();

      if (!config) {
        console.log(
          chalk.yellow('⚠️ No configuration found. Run my-spec-kit init or project new to create one.')
        );
        return;
      }

      console.log(chalk.blue('⚙️ Current configuration:'));
      console.log();
      console.log(chalk.cyan('Name:'), config.name);
      console.log(chalk.cyan('Version:'), config.version);
      if (config.description) {
        console.log(chalk.cyan('Description:'), config.description);
      }
      if (config.author) {
        console.log(chalk.cyan('Author:'), config.author);
      }
      console.log(chalk.cyan('Templates:'), config.templates.length);
      console.log(chalk.cyan('Agents:'), config.agents.length);
      console.log(chalk.cyan('Workflows:'), config.workflows.length);
      console.log(chalk.cyan('Output Directory:'), config.settings.outputDirectory);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(chalk.red('❌ Error showing configuration:'), message);
      logSuggestion(console, 'Run my-spec-kit doctor to validate configuration health before retrying.');
      process.exit(1);
    }
  });

// AI command group
const aiCommand = program
  .command('ai')
  .description('AI-powered specification assistance');

// AI Configure command
aiCommand
  .command('configure')
  .description('Configure AI agents and settings')
  .option('--list', 'List all configured AI agents')
  .option('--enable <agentId>', 'Enable an AI agent')
  .option('--disable <agentId>', 'Disable an AI agent')
  .option('--set-default <agentId>', 'Set default AI agent')
  .action(async (options) => {
    const startTime = performance.now();
    let status: CompletionStatus = 'success';
    
    try {
      console.log(chalk.blue('🤖 AI Configuration'));
      await specKit.initialize();
      
      const configManager = specKit.getConfigManager();
      
      if (options.list) {
        const agents = configManager.getAgents();
        const defaultAgent = configManager.getDefaultAgent();
        
        if (agents.length === 0) {
          console.log(chalk.yellow('⚠️ No AI agents configured.'));
          console.log(chalk.gray('Run \'my-spec-kit ai configure\' without options to set up your first agent.'));
          return;
        }
        
        console.log(chalk.cyan('\n📋 Configured AI Agents:'));
        agents.forEach(agent => {
          const isDefault = agent.id === defaultAgent;
          const status = agent.enabled ? chalk.green('enabled') : chalk.red('disabled');
          const defaultIndicator = isDefault ? chalk.yellow(' (default)') : '';
          
          console.log(`  • ${chalk.white(agent.name)} (${agent.id})`);
          console.log(`    Type: ${agent.type} | Status: ${status}${defaultIndicator}`);
        });
        return;
      }
      
      if (options.enable) {
        await configManager.setAgentEnabled(options.enable, true);
        console.log(chalk.green(`✅ Enabled agent: ${options.enable}`));
        return;
      }
      
      if (options.disable) {
        await configManager.setAgentEnabled(options.disable, false);
        console.log(chalk.green(`✅ Disabled agent: ${options.disable}`));
        return;
      }
      
      if (options.setDefault) {
        await configManager.setDefaultAgent(options.setDefault);
        console.log(chalk.green(`✅ Set default agent: ${options.setDefault}`));
        return;
      }
      
      // Interactive configuration setup
      console.log(chalk.cyan('\n🛠️ Let\'s set up your first AI agent!'));
      
      const { agentType } = await inquirer.prompt([
        {
          type: 'list',
          name: 'agentType',
          message: 'Which AI provider would you like to configure?',
          choices: [
            { name: 'Azure OpenAI (GPT-4, GPT-3.5-turbo)', value: 'azure-openai' },
            { name: 'OpenAI (Coming Soon)', value: 'openai', disabled: true },
            { name: 'Anthropic (Coming Soon)', value: 'anthropic', disabled: true },
          ],
        },
      ]);
      
      if (agentType === 'azure-openai') {
        const azureConfig = await promptForAzureOpenAIConfig();
        
        const agentConfig: AgentConfig = {
          id: azureConfig.id,
          name: azureConfig.name,
          type: 'azure-openai',
          enabled: true,
          settings: {
            endpoint: azureConfig.endpoint,
            apiKey: azureConfig.apiKey,
            deploymentName: azureConfig.deploymentName,
            apiVersion: azureConfig.apiVersion,
            maxTokens: azureConfig.maxTokens,
            temperature: azureConfig.temperature,
            systemPrompt: azureConfig.systemPrompt,
          },
        };
        
        await configManager.addOrUpdateAgent(agentConfig);
        
        // Set as default if it's the first agent
        const agents = configManager.getAgents();
        if (agents.length === 1) {
          await configManager.setDefaultAgent(agentConfig.id);
        }
        
        console.log(chalk.green(`\n✅ Azure OpenAI agent '${azureConfig.name}' configured successfully!`));
        console.log(chalk.gray(`Agent ID: ${azureConfig.id}`));
        console.log(chalk.gray('Next: Try generating a specification with \'my-spec-kit ai generate\''));
      }
    } catch (error) {
      status = 'failure';
      const message = error instanceof SpecKitWrapperError ? error.message : String(error);
      console.error(chalk.red('❌ AI configuration failed:'), message);
      if (error instanceof SpecKitWrapperError && error.remediation) {
        console.error(chalk.yellow(`💡 ${error.remediation}`));
      }
      process.exit(1);
    } finally {
      await finalizeCommandMetrics('ai-configure', startTime, console, {}, status);
    }
  });

// AI Generate command
aiCommand
  .command('generate')
  .description('Generate specifications with AI assistance')
  .option('-t, --template <templateId>', 'AI prompt template to use')
  .option('-o, --output <path>', 'Output file path')
  .option('-a, --agent <agentId>', 'Specific AI agent to use')
  .option('--list-templates', 'List available AI prompt templates')
  .action(async (options) => {
    const startTime = performance.now();
    let status: CompletionStatus = 'success';
    
    try {
      console.log(chalk.blue('🤖 AI-Powered Specification Generation'));
      await specKit.initialize();
      
      const configManager = specKit.getConfigManager();
      const agents = configManager.getEnabledAgents();
      
      if (agents.length === 0) {
        console.error(chalk.red('❌ No AI agents configured or enabled.'));
        console.log(chalk.yellow('Run \'my-spec-kit ai configure\' to set up an AI agent first.'));
        process.exit(1);
      }
      
      // Initialize AI components
      const aiManager = new AIAgentManager();
      const promptEngine = new PromptEngine();
      
      // Load default templates
      promptEngine.createDefaultTemplates();
      
      // Register agents
      for (const agentConfig of agents) {
        try {
          await aiManager.registerAgent(agentConfig);
        } catch (error) {
          console.warn(chalk.yellow(`⚠️ Failed to register agent ${agentConfig.id}: ${error}`));
        }
      }
      
      if (!aiManager.hasAgents()) {
        console.error(chalk.red('❌ No AI agents are available.'));
        console.log(chalk.yellow('Check your agent configuration and try again.'));
        process.exit(1);
      }
      
      if (options.listTemplates) {
        const templates = promptEngine.getTemplates();
        
        console.log(chalk.cyan('\n📋 Available AI Prompt Templates:'));
        templates.forEach(template => {
          console.log(`  • ${chalk.white(template.name)} (${template.id})`);
          console.log(`    Category: ${template.category}`);
          if (template.description) {
            console.log(`    ${chalk.gray(template.description)}`);
          }
          console.log();
        });
        return;
      }
      
      // Select template
      let templateId = options.template;
      if (!templateId) {
        const templates = promptEngine.getTemplates();
        const { selectedTemplate } = await inquirer.prompt([
          {
            type: 'list',
            name: 'selectedTemplate',
            message: 'Which type of specification would you like to generate?',
            choices: templates.map(t => ({
              name: `${t.name} - ${t.description || 'No description'}`,
              value: t.id,
            })),
          },
        ]);
        templateId = selectedTemplate;
      }
      
      const template = promptEngine.getTemplate(templateId);
      
      // Collect template variables
      const variables: Record<string, any> = {};
      
      if (template.variables.length > 0) {
        console.log(chalk.cyan('\n📝 Please provide the following information:'));
        
        for (const variable of template.variables) {
          const prompt: any = {
            name: variable.name,
            message: `${variable.name}${variable.description ? ` (${variable.description})` : ''}:`,
            default: variable.defaultValue,
            validate: (input: any) => {
              if (variable.required && !input) {
                return `${variable.name} is required`;
              }
              return true;
            },
          };
          
          switch (variable.type) {
            case 'boolean':
              prompt.type = 'confirm';
              break;
            case 'number':
              prompt.type = 'number';
              break;
            default:
              prompt.type = 'input';
          }
          
          if (variable.validation?.enum) {
            prompt.type = 'list';
            prompt.choices = variable.validation.enum;
          }
          
          const { [variable.name]: value } = await inquirer.prompt([prompt]);
          variables[variable.name] = value;
        }
      }
      
      // Process template and generate prompt
      console.log(chalk.blue('\n🧠 Processing template and generating prompt...'));
      
      const processedPrompt = await promptEngine.processTemplate(templateId, variables);
      
      // Generate AI response
      console.log(chalk.blue('🤖 Generating specification with AI...'));
      
      const aiRequest: AIGenerationRequest = {
        prompt: processedPrompt,
        templateId,
        variables,
        agentId: options.agent,
      };
      
      const result = await aiManager.generateResponse(aiRequest);
      
      if (!result.success) {
        console.error(chalk.red('❌ AI generation failed:'));
        console.error(chalk.red(result.error?.message || 'Unknown error'));
        process.exit(1);
      }
      
      const response = result.response!;
      
      // Handle output
      let outputPath = options.output;
      if (!outputPath) {
        const timestamp = new Date().toISOString().slice(0, 10);
        const sanitizedTemplate = templateId.replace(/[^a-z0-9]/gi, '-');
        outputPath = `./specs/${sanitizedTemplate}-${timestamp}.md`;
      }
      
      // Ensure output directory exists
      await fs.ensureDir(path.dirname(outputPath));
      
      // Write the specification
      await fs.writeFile(outputPath, response.content, 'utf-8');
      
      // Show success and stats
      console.log(chalk.green('\n✅ Specification generated successfully!'));
      console.log(chalk.gray(`📄 Saved to: ${outputPath}`));
      console.log(chalk.gray(`🤖 Agent: ${response.model}`));
      console.log(chalk.gray(`📊 Tokens used: ${response.tokensUsed.totalTokens}`));
      if (response.tokensUsed.estimatedCost) {
        console.log(chalk.gray(`💰 Estimated cost: $${response.tokensUsed.estimatedCost.toFixed(4)}`));
      }
      console.log(chalk.gray(`⏰ Generated at: ${response.generatedAt.toLocaleString()}`));
      
      if (result.warnings && result.warnings.length > 0) {
        console.log(chalk.yellow('\n⚠️ Warnings:'));
        result.warnings.forEach(warning => {
          console.log(chalk.yellow(`  • ${warning}`));
        });
      }
      
    } catch (error) {
      status = 'failure';
      const message = error instanceof SpecKitWrapperError ? error.message : String(error);
      console.error(chalk.red('❌ AI generation failed:'), message);
      if (error instanceof SpecKitWrapperError && error.remediation) {
        console.error(chalk.yellow(`💡 ${error.remediation}`));
      }
      process.exit(1);
    } finally {
      await finalizeCommandMetrics('ai-generate', startTime, console, {}, status);
    }
  });

program
  .command('doctor')
  .description('Diagnose environment and configuration issues')
  .option('--json', 'Emit the diagnostic report as JSON')
  .action(async (options: DoctorOptions) => {
    try {
      await handleDoctor(options);
    } catch (error) {
      console.error(
        chalk.red('❌ Doctor command failed:'),
        error instanceof Error ? error.message : error
      );
      logSuggestion(console, 'Re-run my-spec-kit doctor --json for detailed diagnostics and share the report with your team.');
      process.exit(1);
    }
  });

// Helper functions
async function promptForName(): Promise<string> {
  const { name } = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'What would you like to name this spec kit?',
      default: 'My Spec Kit',
    },
  ]);
  return name;
}

async function promptForDescription(): Promise<string> {
  const { description } = await inquirer.prompt([
    {
      type: 'input',
      name: 'description',
      message: 'Enter a description (optional):',
      default: '',
    },
  ]);
  return description;
}

async function promptForProjectName(): Promise<string> {
  const { projectName } = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'Project directory name:',
      default: 'my-spec-project',
      validate: (input: string) => (input.trim().length > 0 ? true : 'Project name is required'),
    },
  ]);

  return projectName.trim();
}

const RESUMABLE_ENTRIES = new Set(['specs', '.specify']);
const IGNORED_ENTRIES = new Set(['.DS_Store', 'Thumbs.db']);

async function prepareProjectDirectory(
  targetDir: string,
  force: boolean | undefined,
  fsImpl: typeof fs,
  logger: Logger
): Promise<void> {
  if (!(await fsImpl.pathExists(targetDir))) {
    await fsImpl.ensureDir(targetDir);
    return;
  }

  const contents = (await fsImpl.readdir(targetDir)).filter((entry) => !IGNORED_ENTRIES.has(entry));

  if (contents.length === 0) {
    return;
  }

  const unexpectedEntries = contents.filter((entry) => !RESUMABLE_ENTRIES.has(entry));

  if (unexpectedEntries.length === 0) {
    logger.log(
      chalk.yellow(
        `Detected partial Spec Kit setup in '${path.basename(targetDir)}'. Resuming initialization.`
      )
    );
    return;
  }

  if (force) {
    logger.warn(
      chalk.yellow(
        `--force supplied; continuing despite existing contents: ${unexpectedEntries.join(', ')}`
      )
    );
    return;
  }

  throw new SpecKitWrapperError(
    `Directory '${targetDir}' contains non-spec assets (${unexpectedEntries.join(
      ', '
    )}). Use --force to continue or clean up.`,
    'PROJECT_DIR_NOT_EMPTY',
    { targetDir, unexpected: unexpectedEntries }
  );
}

async function promptForVariables(template: SpecTemplate): Promise<Record<string, any>> {
  const variables: Record<string, any> = {};

  console.log(chalk.blue(`\n📝 Please provide values for template variables:`));

  for (const variable of template.variables) {
    const prompt: any = {
      name: variable.name,
      message: `${variable.name}${variable.description ? ` (${variable.description})` : ''}:`,
      default: variable.defaultValue,
      validate: (input: any) => {
        if (variable.required && !input) {
          return `${variable.name} is required`;
        }
        return true;
      },
    };

    switch (variable.type) {
      case 'boolean':
        prompt.type = 'confirm';
        break;
      case 'number':
        prompt.type = 'number';
        break;
      default:
        prompt.type = 'input';
    }

    if (variable.validation?.enum) {
      prompt.type = 'list';
      prompt.choices = variable.validation.enum;
    }

    const { [variable.name]: value } = await inquirer.prompt([prompt]);
    variables[variable.name] = value;
  }

  return variables;
}

function getDefaultVariables(template: SpecTemplate): Record<string, any> {
  const variables: Record<string, any> = {};

  template.variables.forEach((variable) => {
    if (variable.defaultValue !== undefined) {
      variables[variable.name] = variable.defaultValue;
    } else if (variable.required) {
      // For required variables without defaults, use placeholder values
      switch (variable.type) {
        case 'string':
          variables[variable.name] = `[${variable.name}]`;
          break;
        case 'number':
          variables[variable.name] = 0;
          break;
        case 'boolean':
          variables[variable.name] = false;
          break;
        default:
          variables[variable.name] = `[${variable.name}]`;
      }
    }
  });

  return variables;
}

interface AzureOpenAIConfigPrompt {
  id: string;
  name: string;
  endpoint: string;
  apiKey: string;
  deploymentName: string;
  apiVersion: string;
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
}

async function promptForAzureOpenAIConfig(): Promise<AzureOpenAIConfigPrompt> {
  console.log(chalk.cyan('\n🔧 Azure OpenAI Configuration'));
  console.log(chalk.gray('You\'ll need your Azure OpenAI resource details:'));
  console.log(chalk.gray('  • Endpoint URL'));
  console.log(chalk.gray('  • API Key'));
  console.log(chalk.gray('  • Deployment name (model deployment)\n'));
  
  const config = await inquirer.prompt([
    {
      type: 'input',
      name: 'name',
      message: 'Agent name:',
      default: 'Azure OpenAI GPT-4',
      validate: (input: string) => input.trim().length > 0 || 'Name is required',
    },
    {
      type: 'input',
      name: 'endpoint',
      message: 'Azure OpenAI endpoint URL:',
      default: 'https://your-resource.openai.azure.com/',
      validate: (input: string) => {
        if (!input.trim()) {
return 'Endpoint is required';
}
        try {
          new URL(input);
          return true;
        } catch {
          return 'Please enter a valid URL';
        }
      },
    },
    {
      type: 'password',
      name: 'apiKey',
      message: 'API Key:',
      validate: (input: string) => input.trim().length > 0 || 'API Key is required',
      mask: '*',
    },
    {
      type: 'input',
      name: 'deploymentName',
      message: 'Deployment name:',
      default: 'gpt-4',
      validate: (input: string) => input.trim().length > 0 || 'Deployment name is required',
    },
    {
      type: 'input',
      name: 'apiVersion',
      message: 'API Version:',
      default: '2024-02-15-preview',
    },
    {
      type: 'number',
      name: 'maxTokens',
      message: 'Maximum tokens per request:',
      default: 2000,
      validate: (input: number) => (input > 0 && input <= 128000) || 'Must be between 1 and 128000',
    },
    {
      type: 'number',
      name: 'temperature',
      message: 'Temperature (0.0 = deterministic, 1.0 = creative):',
      default: 0.7,
      validate: (input: number) => (input >= 0 && input <= 1) || 'Must be between 0.0 and 1.0',
    },
    {
      type: 'input',
      name: 'systemPrompt',
      message: 'System prompt (optional):',
      default: 'You are a helpful assistant for creating technical specifications. Be precise, comprehensive, and follow best practices.',
    },
  ]);
  
  // Generate a unique ID
  const id = `azure-openai-${Date.now().toString(36)}`;
  
  return {
    id,
    ...config,
  };
}

// Error handling
process.on('unhandledRejection', (error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(chalk.red('❌ Unhandled error:'), message);
  logSuggestion(console, 'Capture diagnostics with my-spec-kit doctor --json and include the report when seeking help.');
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log(chalk.yellow('\n👋 Goodbye!'));
  process.exit(0);
});

// Parse command line arguments
if (require.main === module) {
  if (process.argv.length === 2) {
    program.help();
  } else {
    program.parse();
  }
}
