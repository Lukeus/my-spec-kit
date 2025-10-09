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

1. **Initialize your configuration:**
   ```bash
   my-spec-kit init --name "My Project Kit" --description "Custom spec kit for my development work"
   ```

2. **Check your configuration:**
   ```bash
   my-spec-kit config
   ```

3. **Generate your first specification:**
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

# Generate specifications
my-spec-kit generate <template-id> [options]

# Show current configuration
my-spec-kit config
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