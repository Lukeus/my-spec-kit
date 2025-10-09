# Configuration Examples

This directory contains various configuration examples showing different ways to set up My Spec Kit for different use cases.

## Configuration Files

### 1. Personal Configuration (`personal-config.yaml`)
A basic configuration suitable for individual developers:
- Simple feature and bug report templates
- Single GitHub Copilot agent
- Basic validation settings
- Personal output directory

**Use this when:**
- You're working alone on projects
- You need simple, straightforward templates
- You want to get started quickly

### 2. Team Configuration (`team-config.yaml`)
A comprehensive configuration for team collaboration:
- Multiple template types (user stories, API docs, PRDs, tech specs)
- Multiple agent configurations
- Defined workflows for feature development
- Strict validation enabled
- Team integrations (Jira, Confluence)

**Use this when:**
- Working with a development team
- Need standardized specification formats
- Require workflow automation
- Want comprehensive documentation templates

## Key Configuration Sections

### Templates
Define the specification templates available in your toolkit:

```yaml
templates:
  - id: "unique-template-id"
    name: "Human Readable Name"
    description: "What this template is for"
    category: "feature|api|prd|technical|custom"
    templatePath: "./path/to/template.md"
    outputFormat: "markdown|yaml|json"
    variables:
      - name: "variableName"
        type: "string|number|boolean|array|object"
        description: "Description for prompts"
        required: true|false
        defaultValue: "optional default"
        validation:
          enum: ["option1", "option2"]  # for dropdowns
          min: 1                        # for numbers
          max: 100                      # for numbers
          pattern: "regex pattern"      # for string validation
```

### Agents
Configure AI agents for enhanced specification generation:

```yaml
agents:
  - id: "agent-id"
    name: "Agent Name"
    type: "github-copilot|openai|anthropic|custom"
    enabled: true|false
    settings:
      model: "gpt-4"
      temperature: 0.3
      maxTokens: 2048
```

### Workflows
Define automated workflows for complex specification processes:

```yaml
workflows:
  - id: "workflow-id"
    name: "Workflow Name"
    description: "What this workflow does"
    enabled: true
    steps:
      - id: "step-1"
        name: "Step Name"
        type: "template|command|validation|agent"
        config:
          templateId: "template-to-use"
        dependencies: ["previous-step-id"]
    triggers:
      - type: "manual|file-change|git-hook|schedule"
        config: {}
```

### Settings
Global settings for the toolkit:

```yaml
settings:
  outputDirectory: "./output/path"    # Where to save generated specs
  defaultAgent: "agent-id"            # Default AI agent to use
  autoSave: true|false               # Automatically save generated specs
  validation:
    enabled: true|false              # Enable validation
    strict: true|false               # Strict mode
  integrations:
    git: true|false                  # Git integration
    github: true|false               # GitHub integration
    vscode: true|false               # VS Code integration
```

## Using Configuration Files

### Method 1: Default Location
Place your configuration file at `~/.my-spec-kit/config.yaml`

```bash
# Create the directory
mkdir -p ~/.my-spec-kit

# Copy a configuration example
cp personal-config.yaml ~/.my-spec-kit/config.yaml

# Edit as needed
nano ~/.my-spec-kit/config.yaml
```

### Method 2: Environment Variable
Use the `MY_SPEC_KIT_CONFIG` environment variable:

```bash
# Set the config path
export MY_SPEC_KIT_CONFIG=./examples/02-configuration/team-config.yaml

# Use My Spec Kit
my-spec-kit config
```

### Method 3: Initialize and Customize
Use the init command and then customize:

```bash
# Initialize with defaults
my-spec-kit init --name "My Custom Kit"

# Find and edit the generated config
my-spec-kit config  # Shows config location
nano ~/.my-spec-kit/config.yaml
```

## Configuration Best Practices

### 1. Start Simple
Begin with the personal configuration and add complexity as needed:

```yaml
# Start with this
templates:
  - id: "basic-feature"
    # ... simple template

# Then add more as you need them
templates:
  - id: "basic-feature"
    # ... existing
  - id: "user-story"
    # ... new template
```

### 2. Use Meaningful IDs
Choose clear, descriptive IDs for templates and workflows:

```yaml
# Good
- id: "api-endpoint-spec"
- id: "user-story-with-acceptance-criteria"

# Avoid
- id: "template1"
- id: "spec"
```

### 3. Validate Your Configuration
After editing, test your configuration:

```bash
# Check configuration loads properly
my-spec-kit config

# Try generating a spec
my-spec-kit generate your-template-id --interactive
```

### 4. Version Your Configuration
Keep your configuration in version control:

```bash
# Create a git repo for your configs
mkdir my-spec-configs
cd my-spec-configs
git init

# Add your configs
cp ~/.my-spec-kit/config.yaml ./team-config.yaml
git add team-config.yaml
git commit -m "Initial team configuration"
```

### 5. Document Custom Templates
Always include descriptions for custom templates:

```yaml
- id: "custom-template"
  name: "Custom Template"
  description: "Explain what this template is for and when to use it"
  # ... rest of config
```

## Troubleshooting Configuration

### Invalid YAML Syntax
```bash
# Check YAML syntax
python -c "import yaml; yaml.safe_load(open('config.yaml'))"
# or
npx js-yaml config.yaml
```

### Template Not Found
- Verify `templatePath` points to an existing file
- Use absolute paths or paths relative to the config file location
- Check file permissions

### Agent Configuration Issues
- Ensure API keys are set in environment variables (not in config files)
- Verify agent type is supported
- Check network connectivity for external APIs

### Validation Errors
- Review the error messages carefully
- Check required fields are present
- Verify enum values match exactly (case-sensitive)

## Next Steps

- Explore `../03-templates/` for template examples
- See `../04-programmatic-api/` for API usage
- Check `../05-workflows/` for workflow examples