# My Spec Kit 🌱

A personal wrapper application for [GitHub's spec-kit toolkit](https://github.com/github/spec-kit) that enables custom spec-driven development workflows.

## 🚀 Overview

My Spec Kit provides a TypeScript-based interface to GitHub's spec-kit, allowing you to create, manage, and use personalized specification templates and workflows. It's designed to streamline your spec-driven development process with customizable templates, multiple configuration profiles, and an intuitive command-line interface.

### Key Features

- 📝 **Custom Templates**: Create and manage your own specification templates
- 👤 **Multiple Profiles**: Switch between different configuration profiles for different projects
- 🔧 **TypeScript Support**: Built with TypeScript for type safety and better developer experience
- 🎯 **Interactive CLI**: User-friendly command-line interface with interactive prompts
- ⚙️ **Flexible Configuration**: Highly customizable settings and workflows
- 🔄 **Spec-Kit Integration**: Seamless integration with GitHub's spec-kit toolkit

## 📦 Installation

### Prerequisites

- Node.js 16 or higher
- npm or yarn
- Git

### Option 1: Install from Source

```bash
# Clone the repository
git clone https://github.com/yourusername/my-spec-kit.git
cd my-spec-kit

# Install dependencies
npm install

# Build the project
npm run build

# Install globally (optional)
npm install -g .
```

### Option 2: Local Development Setup

```bash
# Clone and setup
git clone https://github.com/yourusername/my-spec-kit.git
cd my-spec-kit
npm install
npm run build

# Use with npx
npx my-spec-kit --help
```

## 🎯 Quick Start

### 1. Initialize Your Configuration

```bash
# Interactive initialization
my-spec-kit init

# Or with parameters
my-spec-kit init --name "My Project Kit" --description "Custom spec kit for my project"
```

### 2. Generate Your First Specification

```bash
# Interactive generation
my-spec-kit generate basic-feature --interactive

# Quick generation with defaults
my-spec-kit generate basic-feature --output ./my-feature-spec.md
```

### 3. Explore Available Commands

```bash
# Show current configuration
my-spec-kit config

# List available templates
my-spec-kit list

# Get help
my-spec-kit --help
```

## 📚 Usage Guide

### Command Reference

#### Core Commands

- `my-spec-kit init` - Initialize a new spec-kit configuration
- `my-spec-kit generate <template-id>` - Generate a specification using a template
- `my-spec-kit config` - Show current configuration
- `my-spec-kit --help` - Display help information

#### Template Management

- `my-spec-kit list` - List all available templates
- `my-spec-kit list --category feature` - Filter templates by category

#### Profile Management

- `my-spec-kit profile create <name>` - Create a new profile
- `my-spec-kit profile list` - List all profiles  
- `my-spec-kit profile switch <profile-id>` - Switch to a different profile

### Templates

My Spec Kit comes with a default template and supports custom templates:

#### Default Template: Basic Feature Spec

- **ID**: `basic-feature`
- **Category**: `feature`
- **Variables**:
  - `featureName` (required): Name of the feature
  - `description` (required): Feature description
  - `priority` (optional): Priority level (low, medium, high, critical)

#### Creating Custom Templates

Templates are stored in your configuration and can include:

- **Variables**: Define required and optional input variables
- **Validation**: Set validation rules for variables
- **Output Format**: Markdown, YAML, or JSON
- **Categories**: Organize templates by category

### Configuration Profiles

Profiles allow you to maintain different configurations for different projects:

```bash
# Create a work profile
my-spec-kit profile create "Work Projects" -d "Configuration for work-related projects"

# Create a personal profile
my-spec-kit profile create "Personal" -d "Configuration for personal projects"

# Switch between profiles
my-spec-kit profile switch <profile-id>
```

## 🏗️ Project Structure

```
my-spec-kit/
├── src/
│   ├── cli/                    # Command-line interface
│   │   └── cli.ts             # Main CLI implementation
│   ├── config/                 # Configuration management
│   │   └── ConfigManager.ts   # Profile and config handling
│   ├── lib/                    # Core library
│   │   └── SpecKitWrapper.ts  # Main wrapper class
│   ├── types/                  # TypeScript type definitions
│   │   └── index.ts           # Shared types and interfaces
│   └── index.ts               # Main entry point
├── dist/                       # Compiled JavaScript output
├── templates/                  # Template files
├── examples/                   # Usage examples
├── docs/                       # Documentation
└── tests/                      # Test files
```

## 🔧 Development

### Scripts

```bash
# Build the project
npm run build

# Development mode with watch
npm run dev

# Run tests
npm run test

# Lint code
npm run lint

# Format code
npm run format

# Clean build directory
npm run clean
```

### Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Make your changes and add tests
4. Run linting: `npm run lint`
5. Format code: `npm run format`
6. Build and test: `npm run build && npm run test`
7. Commit your changes: `git commit -m 'Add new feature'`
8. Push to the branch: `git push origin feature/new-feature`
9. Submit a pull request

### Code Quality

This project uses:

- **ESLint**: For code linting and style enforcement
- **Prettier**: For consistent code formatting
- **TypeScript**: For type safety and better development experience
- **Jest**: For testing (when implemented)

## 📄 Configuration

### Configuration File Structure

```yaml
version: "1.0.0"
name: "My Spec Kit"
description: "Personal spec-kit configuration"
author: "your-username"

templates:
  - id: "basic-feature"
    name: "Basic Feature Spec"
    description: "A basic template for feature specifications"
    category: "feature"
    templatePath: "./templates/feature-spec.md"
    outputFormat: "markdown"
    variables:
      - name: "featureName"
        type: "string"
        required: true
      # ... more variables

agents:
  - id: "github-copilot"
    name: "GitHub Copilot"
    type: "github-copilot"
    enabled: true

workflows: []

settings:
  outputDirectory: "./specs"
  autoSave: true
  validation:
    enabled: true
    strict: false
  integrations:
    git: true
    github: true
    vscode: true
```

### Environment Variables

- `SPEC_KIT_PATH`: Path to the spec-kit CLI (defaults to 'specify')
- `MY_SPEC_KIT_CONFIG`: Custom configuration file path

## 🤝 Integration with GitHub Spec-Kit

This wrapper is designed to work seamlessly with [GitHub's spec-kit](https://github.com/github/spec-kit). Make sure you have spec-kit installed and available in your PATH:

```bash
# Install spec-kit (example - check official docs for latest instructions)
curl -sSL https://github.com/github/spec-kit/releases/latest/download/install.sh | sh
```

## 📋 Roadmap

- [ ] **Template Marketplace**: Share and discover templates
- [ ] **Workflow Automation**: Advanced workflow support
- [ ] **Integration Plugins**: VS Code, GitHub Actions
- [ ] **Cloud Sync**: Sync configurations across devices
- [ ] **Team Collaboration**: Shared team configurations
- [ ] **Analytics**: Usage analytics and insights

## 🐛 Troubleshooting

### Common Issues

1. **Command not found**: Ensure the package is installed globally or use `npx`
2. **Permission errors**: Check file permissions in your configuration directory
3. **Template not found**: Verify template ID and configuration
4. **Spec-kit integration**: Ensure spec-kit is installed and in PATH

### Debug Mode

Enable verbose logging by setting the environment variable:

```bash
DEBUG=my-spec-kit:* my-spec-kit <command>
```

## 📊 Estimated Development Cost

Based on the complexity and features implemented:

- **Initial Development**: ~40-60 hours
- **Testing & Documentation**: ~15-20 hours
- **Polish & Refinement**: ~10-15 hours
- **Total Estimated Cost**: ~65-95 hours

*This includes TypeScript setup, CLI implementation, configuration management, error handling, and comprehensive documentation.*

## 📜 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [GitHub Spec-Kit](https://github.com/github/spec-kit) - The underlying toolkit this project wraps
- [Commander.js](https://github.com/tj/commander.js) - Command-line interface framework
- [Inquirer.js](https://github.com/SBoudrias/Inquirer.js) - Interactive command-line user interfaces

## 📞 Support

- 🐛 [Report Issues](https://github.com/yourusername/my-spec-kit/issues)
- 💬 [Discussions](https://github.com/yourusername/my-spec-kit/discussions)
- 📧 Email: your.email@example.com

---

<div align="center">
  <strong>Built with ❤️ for better spec-driven development</strong>
</div>