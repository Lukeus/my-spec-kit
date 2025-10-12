# User Guide

Welcome to My Spec Kit! This guide will help you get started with using My Spec Kit effectively, whether you're working individually or as part of a team.

## Table of Contents

- [Getting Started](#getting-started)
- [Basic Usage](#basic-usage)
- [Configuration](#configuration)
- [Templates](#templates)
- [Advanced Features](#advanced-features)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

## Getting Started

### Installation

1. **Clone and install:**
   ```bash
   git clone https://github.com/yourusername/my-spec-kit.git
   cd my-spec-kit
   npm install
   npm run build
   ```

2. **Install globally (optional):**
   ```bash
   npm install -g .
   ```

3. **Or use with npx:**
   ```bash
   npx my-spec-kit --help
   ```

### First Steps

1. **Create a fresh Spec Kit workspace:**
   ```bash
   my-spec-kit project new my-spec-project --profile "Starter"
   ```
   - The environment validator confirms `specify`, git status, and writable config paths before writing files.
   - If `.specify/` or `specs/` already exist, the command resumes setup instead of overwriting contents. Use `--force` only if you intentionally want to ignore other files.
   - On completion the CLI prints follow-up slash commands such as `/speckit.specify` and `/speckit.plan`.
   - Set `MY_SPEC_KIT_METRICS_PATH=./telemetry/onboarding.ndjson` before running to log onboarding timings for Success Criterion SC-001.

2. **Onboard an existing repository:**
   ```bash
   cd existing-repo
   my-spec-kit project extend --dry-run
   ```
   - Review the dry-run report for missing directories or configuration updates.
   - Re-run without `--dry-run` to scaffold required assets once the plan looks correct. The command only touches `.specify/` and `specs/` plus the output directory setting.
   - Use `--no-git-check` only when you understand the risk; the CLI will warn that git validation is skipped and recommends re-running once the repository is initialized.

3. **Check your configuration:**
   ```bash
   my-spec-kit config
   ```

4. **Generate your first specification:**
   ```bash
   my-spec-kit generate basic-feature --interactive
   ```

## Basic Usage

### Command Line Interface

My Spec Kit provides a simple command-line interface for all operations:

```bash
# Show help
my-spec-kit --help

# Initialize configuration
my-spec-kit init [options]

# Scaffold or extend projects
my-spec-kit project new [project-name] [options]
my-spec-kit project extend [options]

# Generate specifications
my-spec-kit generate <template-id> [options]

# Show current configuration
my-spec-kit config

# Diagnose environment and configuration issues
my-spec-kit doctor [--json]
```

### Interactive Mode

For the best experience, use interactive mode when generating specifications:

```bash
my-spec-kit generate basic-feature --interactive
```

This will prompt you for all required variables:

```
📝 Please provide values for template variables:

? featureName: User Authentication System
? description: Implement OAuth2 authentication with social login support
? priority: (Use arrow keys)
  ❯ low
    medium
    high
    critical
```

### Non-Interactive Mode

For automation or when you know all the values:

```bash
my-spec-kit generate basic-feature --output ./specs/auth-feature.md
```

This uses default values or placeholders for variables.

### Doctor Command

Use the doctor command to audit your environment, configuration, and templates:

```bash
my-spec-kit doctor
```

- Results are grouped by category (environment, configuration, output, templates).
- Each failure includes actionable remediation guidance; warnings highlight optional follow-up work.
- Use `--json` to integrate with other tooling or capture diagnostics programmatically.

### Project Extend Workflow

Run a dry run first to see what the CLI would change:

```bash
my-spec-kit project extend --dry-run
```

- `existing` paths remain untouched; `pending` entries highlight directories to be created.
- When ready, drop the flag to scaffold missing artifacts:

```bash
my-spec-kit project extend
```

The command updates the configuration output directory to `./specs` if needed and then prints recommended slash commands for the next step.
If git is not yet initialized but you have backups in place, add `--no-git-check` to bypass git verification (a warning will be logged and metrics record the override).

## Configuration

### Configuration File Location

My Spec Kit stores its configuration in:
- **Default:** `~/.my-spec-kit/config.yaml`
- **Custom:** Set `MY_SPEC_KIT_CONFIG` environment variable

### Configuration Structure

The configuration file contains:

1. **Basic Information:**
   - Project name and description
   - Author information
   - Version

2. **Templates:**
   - Available specification templates
   - Template variables and validation rules
   - Output formats

3. **Agents:**
   - AI agent configurations
   - API settings and models

4. **Workflows:**
   - Automated workflow definitions
   - Step sequences and dependencies

5. **Settings:**
   - Output directories
   - Validation preferences
   - Integration settings

### Editing Configuration

You can edit the configuration file directly:

```bash
# Find configuration location
my-spec-kit config

# Edit with your preferred editor
nano ~/.my-spec-kit/config.yaml
```

Or use environment variables for different configurations:

```bash
# Use project-specific configuration
export MY_SPEC_KIT_CONFIG=./project-config.yaml
my-spec-kit config
```

## Templates

### Using Built-in Templates

My Spec Kit comes with several built-in templates:

- **basic-feature**: General feature specifications
- **user-story**: User story format with acceptance criteria
- **rest-api**: REST API endpoint documentation
- **prd**: Product requirements document
- **tech-spec**: Technical design document

### Template Variables

Each template defines variables that you provide when generating specifications:

- **Required variables**: Must be provided
- **Optional variables**: Have default values
- **Validated variables**: Must match specific patterns or values

### Creating Custom Templates

1. **Create a template file:**
   ```markdown
   # {{title}}

   ## Overview
   {{description}}

   ## Details
   {{details}}
   ```

2. **Add to configuration:**
   ```yaml
   templates:
     - id: "my-custom-template"
       name: "My Custom Template"
       description: "Template for my specific needs"
       category: "custom"
       templatePath: "./templates/my-template.md"
       outputFormat: "markdown"
       variables:
         - name: "title"
           type: "string"
           required: true
         - name: "description"
           type: "string"
           required: true
         - name: "details"
           type: "string"
           required: false
           defaultValue: "Details to be added"
   ```

### Variable Types and Validation

- **string**: Text input with optional pattern validation
- **number**: Numeric input with min/max constraints
- **boolean**: True/false values
- **array**: Lists of values
- **object**: Complex nested structures

Example validation rules:

```yaml
variables:
  - name: "priority"
    type: "string"
    required: true
    validation:
      enum: ["low", "medium", "high", "critical"]
  
  - name: "storyPoints"
    type: "number"
    required: false
    validation:
      min: 1
      max: 21
  
  - name: "email"
    type: "string"
    required: true
    validation:
      pattern: "^[\\w-\\.]+@([\\w-]+\\.)+[\\w-]{2,4}$"
```

## Advanced Features

### AI Agents Integration

Configure AI agents to enhance specification generation:

```yaml
agents:
  - id: "github-copilot"
    name: "GitHub Copilot"
    type: "github-copilot"
    enabled: true
    settings:
      model: "gpt-4"
      temperature: 0.3
```

### Workflows

Create automated workflows for complex processes:

```yaml
workflows:
  - id: "feature-development"
    name: "Feature Development Workflow"
    description: "Complete workflow for feature development"
    enabled: true
    steps:
      - id: "user-story"
        name: "Create User Story"
        type: "template"
        config:
          templateId: "user-story"
      - id: "tech-spec"
        name: "Technical Specification"
        type: "template"
        config:
          templateId: "tech-spec"
        dependencies: ["user-story"]
    triggers:
      - type: "manual"
        config: {}
```

### Integration with External Tools

Enable integrations with your development tools:

```yaml
settings:
  integrations:
    git: true          # Git hook integration
    github: true       # GitHub API integration
    vscode: true       # VS Code extension support
    jira: true         # Jira integration
    confluence: true   # Confluence integration
```

## Best Practices

### For Individual Developers

1. **Start Simple:**
   - Begin with the basic-feature template
   - Add complexity as you understand the system
   - Use interactive mode until you're comfortable

2. **Organize Your Specs:**
   - Use consistent naming conventions
   - Create directory structures for different projects
   - Version control your generated specifications

3. **Customize Templates:**
   - Create templates that match your workflow
   - Include all information you typically need
   - Use validation to ensure consistency

### For Teams

1. **Shared Configuration:**
   - Keep configuration in version control
   - Define team standards for templates
   - Use consistent variable naming

2. **Template Standards:**
   - Define required fields for all templates
   - Include approval sections in templates
   - Use categories to organize templates

3. **Workflow Integration:**
   - Integrate with your project management tools
   - Use workflows for complex processes
   - Automate repetitive tasks

### General Best Practices

1. **Version Control:**
   ```bash
   # Keep your configuration in git
   git add ~/.my-spec-kit/config.yaml
   git commit -m "Update spec kit configuration"
   ```

2. **Backup Configuration:**
   ```bash
   # Backup your configuration
   cp ~/.my-spec-kit/config.yaml ./backup-config.yaml
   ```

3. **Testing Templates:**
   ```bash
   # Test new templates with sample data
   my-spec-kit generate new-template --interactive
   ```

4. **Documentation:**
   - Document your custom templates
   - Include usage examples
   - Maintain a team guide

## Troubleshooting

### Common Issues

#### Command Not Found

**Problem:** `my-spec-kit: command not found`

**Solutions:**
1. Install globally: `npm install -g .`
2. Use npx: `npx my-spec-kit`
3. Use npm script: `npm run cli`

#### Configuration Issues

**Problem:** Configuration not loading or invalid

**Solutions:**
1. Check file location: `my-spec-kit config`
2. Validate YAML syntax:
   ```bash
   python -c "import yaml; yaml.safe_load(open('config.yaml'))"
   ```
3. Reset to defaults: `my-spec-kit init --force`

#### Template Not Found

**Problem:** Template ID doesn't exist

**Solutions:**
1. List available templates: Check configuration
2. Verify template ID spelling
3. Check templatePath exists

#### Extend Command Blocked

**Problem:** `project extend` exits with `PROJECT_DIR_NOT_EMPTY`

**Solutions:**
1. Ensure only `.specify/` and `specs/` exist in the target directory before running the command. Other files cause the safety check to stop.
2. Use `my-spec-kit project extend --dry-run` to confirm which paths will be created.
3. Pass `--force` only after reviewing backups; the flag tells the CLI to proceed even when unrelated files are present.

#### Generation Failures

**Problem:** Specification generation fails

**Solutions:**
1. Check variable requirements
2. Verify template file exists
3. Check output directory permissions
4. Use debug mode: `DEBUG=my-spec-kit:* my-spec-kit generate`

### Debug Mode

Enable verbose logging for troubleshooting:

```bash
DEBUG=my-spec-kit:* my-spec-kit generate basic-feature --interactive
```

### Getting Help

1. **Built-in Help:**
   ```bash
   my-spec-kit --help
   my-spec-kit generate --help
   ```

2. **Configuration Check:**
   ```bash
   my-spec-kit config
   ```

3. **Example Usage:**
   - Check the `examples/` directory for usage examples
   - Review template files for expected formats

4. **Community Support:**
   - GitHub Issues: Report bugs and feature requests
   - Discussions: Ask questions and share tips

### Performance Tips

1. **Large Templates:**
   - Keep template files reasonably sized
   - Use includes for common sections

2. **Batch Operations:**
   - Use programmatic API for multiple generations
   - Consider workflow automation

3. **Configuration Size:**
   - Limit number of templates if experiencing slowness
   - Use external template files rather than inline content

### Telemetry And Benchmarks

1. **Enable timing capture:** set `MY_SPEC_KIT_METRICS_PATH` to a writable file before running onboarding commands. Each line contains JSON with `event`, `durationMs`, `status`, and contextual metadata for trend analysis.
2. **Analyze metrics quickly:** use tools like `jq` or spreadsheets to aggregate durations: `jq 'select(.event=="project-new") | .durationMs' telemetry/onboarding.ndjson`.
3. **Guard performance in CI:** after `npm run build`, execute `npm run perf:ci` to ensure the CLI help and doctor commands complete within the 5-second objective.

## Next Steps

Now that you understand the basics:

1. **Explore Examples:**
   - Check the `examples/` directory
   - Try different template types
   - Experiment with workflows

2. **Customize Your Setup:**
   - Create templates for your specific needs
   - Configure AI agents if available
   - Set up team workflows

3. **Advanced Usage:**
   - Use the programmatic API
   - Integrate with your development tools
   - Create custom workflows

4. **Contribute:**
   - Share your templates with the community
   - Report issues and suggest improvements
   - Help improve documentation