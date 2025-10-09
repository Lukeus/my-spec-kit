#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { MySpecKit } from '../index';
import { SpecTemplate } from '../types';

const program = new Command();
const specKit = new MySpecKit();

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
      console.log(chalk.blue('🌱 Initializing My Spec Kit...'));

      const name = options.name || (await promptForName());
      const description = options.description || (await promptForDescription());

      await specKit.initialize({
        name,
        description,
      });

      console.log(chalk.green('✅ Spec Kit initialized successfully!'));
      console.log(chalk.gray(`Configuration saved as: ${name}`));
    } catch (error) {
      console.error(chalk.red('❌ Error initializing spec kit:'), error);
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
      console.log(chalk.blue(`📝 Generating spec using template: ${templateId}`));

      await specKit.initialize();
      const templates = await specKit.listTemplates();
      const template = templates.find((t) => t.id === templateId);

      if (!template) {
        console.error(chalk.red(`❌ Template '${templateId}' not found`));
        console.log(chalk.yellow('Available templates:'));
        templates.forEach((t) => {
          console.log(chalk.gray(`  - ${t.id}: ${t.name}`));
        });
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
        console.log(chalk.green('✅ Specification generated successfully!'));
        console.log(chalk.gray(`Output: ${result.outputPath}`));
      } else {
        console.error(chalk.red('❌ Generation failed:'));
        result.errors?.forEach((error) => {
          console.error(chalk.red(`  - ${error}`));
        });
        process.exit(1);
      }
    } catch (error) {
      console.error(chalk.red('❌ Error generating specification:'), error);
      process.exit(1);
    }
  });

// List templates command
program
  .command('list')
  .alias('ls')
  .description('List available templates')
  .option('-c, --category <category>', 'Filter by category')
  .action(async (options) => {
    try {
      await specKit.initialize();
      let templates = await specKit.listTemplates();

      if (options.category) {
        templates = templates.filter((t) => t.category === options.category);
      }

      if (templates.length === 0) {
        console.log(chalk.yellow('No templates found'));
        return;
      }

      console.log(chalk.blue('📋 Available Templates:'));
      console.log();

      templates.forEach((template) => {
        console.log(chalk.cyan(`${template.id}`) + chalk.gray(` (${template.category})`));
        console.log(chalk.white(`  ${template.name}`));
        if (template.description) {
          console.log(chalk.gray(`  ${template.description}`));
        }
        console.log(chalk.gray(`  Variables: ${template.variables.length}`));
        console.log();
      });
    } catch (error) {
      console.error(chalk.red('❌ Error listing templates:'), error);
      process.exit(1);
    }
  });

// Profile management commands
const profileCmd = program.command('profile').description('Manage configuration profiles');

profileCmd
  .command('create <name>')
  .description('Create a new profile')
  .option('-d, --description <description>', 'Profile description')
  .action(async (name, options) => {
    try {
      console.log(chalk.blue(`👤 Creating profile: ${name}`));

      const profile = await specKit.createProfile(name, options.description);

      console.log(chalk.green('✅ Profile created successfully!'));
      console.log(chalk.gray(`Profile ID: ${profile.id}`));
      console.log(chalk.gray(`Config path: ${profile.configPath}`));
    } catch (error) {
      console.error(chalk.red('❌ Error creating profile:'), error);
      process.exit(1);
    }
  });

profileCmd
  .command('list')
  .description('List all profiles')
  .action(async () => {
    try {
      const profiles = await specKit.listProfiles();

      if (profiles.length === 0) {
        console.log(chalk.yellow('No profiles found'));
        return;
      }

      console.log(chalk.blue('👤 Available Profiles:'));
      console.log();

      profiles.forEach((profile) => {
        console.log(
          chalk.cyan(profile.name) + (profile.isDefault ? chalk.yellow(' (default)') : '')
        );
        if (profile.description) {
          console.log(chalk.gray(`  ${profile.description}`));
        }
        console.log(chalk.gray(`  ID: ${profile.id}`));
        console.log(chalk.gray(`  Last modified: ${profile.lastModified}`));
        console.log();
      });
    } catch (error) {
      console.error(chalk.red('❌ Error listing profiles:'), error);
      process.exit(1);
    }
  });

profileCmd
  .command('switch <profile-id>')
  .description('Switch to a different profile')
  .action(async (profileId) => {
    try {
      console.log(chalk.blue(`🔄 Switching to profile: ${profileId}`));

      await specKit.switchProfile(profileId);

      console.log(chalk.green('✅ Profile switched successfully!'));
    } catch (error) {
      console.error(chalk.red('❌ Error switching profile:'), error);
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
        console.log(chalk.yellow('No configuration found'));
        return;
      }

      console.log(chalk.blue('⚙️  Current Configuration:'));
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
      console.error(chalk.red('❌ Error showing configuration:'), error);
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

// Error handling
process.on('unhandledRejection', (error) => {
  console.error(chalk.red('❌ Unhandled error:'), error);
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log(chalk.yellow('\n👋 Goodbye!'));
  process.exit(0);
});

// Parse command line arguments
if (process.argv.length === 2) {
  program.help();
} else {
  program.parse();
}
