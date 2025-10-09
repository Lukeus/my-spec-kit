# CLI Usage Examples

This directory contains examples of how to use My Spec Kit's command-line interface effectively.

## Basic Commands

### 1. Initialize a New Configuration

```bash
# Interactive initialization (recommended for first-time users)
my-spec-kit init

# Initialize with specific parameters
my-spec-kit init --name "My Project Kit" --description "Custom spec kit for my project"

# Quick setup with defaults
my-spec-kit init --name "Quick Setup"
```

### 2. Generate Specifications

```bash
# Interactive generation (prompts for all variables)
my-spec-kit generate basic-feature --interactive

# Generate with specific output path
my-spec-kit generate basic-feature --output ./specs/my-feature.md

# Quick generation with defaults (uses placeholder values)
my-spec-kit generate basic-feature

# Using the short alias
my-spec-kit gen basic-feature --interactive
```

### 3. View Configuration

```bash
# Show current configuration details
my-spec-kit config

# This displays:
# - Configuration name and version
# - Available templates count
# - Agent configurations
# - Workflow configurations
# - Output directory settings
```

### 4. Get Help

```bash
# Show general help
my-spec-kit --help

# Show help for specific command
my-spec-kit generate --help
my-spec-kit init --help
```

## Example Workflows

### First-Time Setup
```bash
# 1. Initialize your configuration
my-spec-kit init --name "My Development Kit"

# 2. Check the configuration was created
my-spec-kit config

# 3. Generate your first spec
my-spec-kit generate basic-feature --interactive
```

### Daily Usage
```bash
# Generate a feature spec quickly
my-spec-kit gen basic-feature --output ./current-project/feature-spec.md --interactive

# Check current settings
my-spec-kit config
```

## Interactive Mode Examples

When you use `--interactive` flag, you'll be prompted for template variables:

```
📝 Please provide values for template variables:

? featureName: User Authentication System
? description: Implement OAuth2 authentication with social login support
? priority: high
```

## Error Scenarios and Solutions

### Command Not Found
```bash
$ my-spec-kit init
# Error: command not found

# Solutions:
# 1. Install globally
npm install -g .

# 2. Use npx
npx my-spec-kit init

# 3. Use npm script
npm run cli -- init
```

### Template Not Found
```bash
$ my-spec-kit generate unknown-template
# ❌ Template 'unknown-template' not found
# Available templates:
#   - basic-feature: Basic Feature Spec

# Solution: Use available template IDs or create custom templates
```

### Missing Configuration
```bash
$ my-spec-kit generate basic-feature
# ❌ No configuration found

# Solution: Initialize first
my-spec-kit init
```

## Tips and Best Practices

1. **Use Interactive Mode Initially**: Start with `--interactive` to understand available options
2. **Check Configuration Regularly**: Use `my-spec-kit config` to verify your setup
3. **Use Descriptive Output Paths**: Specify meaningful file names with `--output`
4. **Leverage Aliases**: Use `gen` instead of `generate` for faster typing
5. **Read Help Text**: Each command has detailed help available

## Advanced Usage Patterns

### Batch Generation
```bash
# Generate multiple specs with different templates
my-spec-kit gen basic-feature --output ./specs/auth-feature.md
my-spec-kit gen basic-feature --output ./specs/payment-feature.md
```

### Environment-Specific Configuration
```bash
# Use different config for different environments
MY_SPEC_KIT_CONFIG=./config/dev-config.yaml my-spec-kit config
MY_SPEC_KIT_CONFIG=./config/prod-config.yaml my-spec-kit config
```

## Debugging Tips

Enable debug output for troubleshooting:

```bash
# Enable debug logging
DEBUG=my-spec-kit:* my-spec-kit init

# This shows internal operations and can help diagnose issues
```

## Next Steps

- Explore `../02-configuration/` for configuration examples
- See `../03-templates/` for template creation examples
- Check `../04-programmatic-api/` for API usage examples