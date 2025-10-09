# My Spec Kit Examples

This directory contains comprehensive examples demonstrating how to use My Spec Kit in various scenarios. Each example includes detailed documentation and can be run independently.

## 📁 Directory Structure

```
examples/
├── 01-cli-usage/              # Basic CLI command examples
├── 02-configuration/          # Configuration file examples
├── 03-templates/              # Template examples for different spec types
├── 04-programmatic-api/       # Using the library programmatically
├── 05-workflows/              # Advanced workflow examples
└── README.md                  # This file
```

## 🚀 Quick Start

1. **Prerequisites**: Ensure My Spec Kit is installed and built:
   ```bash
   npm install
   npm run build
   ```

2. **Try the examples**: Navigate to any example directory and follow the README instructions.

## 📚 Example Categories

### 1. CLI Usage Examples (`01-cli-usage/`)
Learn how to use the command-line interface effectively:
- **Basic Commands**: Initialize, generate specs, view configuration
- **Interactive Mode**: Using prompts and interactive features
- **Batch Operations**: Running multiple operations
- **Error Handling**: Common error scenarios and solutions

### 2. Configuration Examples (`02-configuration/`)
Understand different configuration setups:
- **Basic Configuration**: Simple setup for individual users
- **Team Configuration**: Shared team settings and templates
- **Multi-Profile Setup**: Managing multiple project configurations
- **Advanced Settings**: Complex validation rules and integrations

### 3. Template Examples (`03-templates/`)
Explore various specification template types:
- **Feature Specifications**: User story and feature templates
- **API Documentation**: REST API and GraphQL spec templates
- **Product Requirements**: PRD and technical requirement templates
- **Architecture Documents**: System design and technical spec templates
- **Custom Templates**: Building your own template types

### 4. Programmatic API Examples (`04-programmatic-api/`)
Use My Spec Kit programmatically in your code:
- **Basic Library Usage**: Initialize and use the core library
- **Custom Integration**: Integrate into existing Node.js applications
- **Batch Processing**: Process multiple specifications programmatically
- **Error Handling**: Proper error handling in programmatic usage

### 5. Workflow Examples (`05-workflows/`)
Advanced usage patterns and integrations:
- **Git Integration**: Automated spec generation on git hooks
- **CI/CD Integration**: Using in continuous integration pipelines
- **IDE Integration**: VS Code and editor integrations
- **Team Workflows**: Collaborative specification workflows

## 🎯 Example Usage Patterns

### For Individual Developers
Start with:
1. `01-cli-usage/basic-commands.md` - Learn the CLI basics
2. `02-configuration/personal-config.yaml` - Set up your personal configuration
3. `03-templates/feature-spec/` - Try generating your first feature spec

### For Teams
Start with:
1. `02-configuration/team-config.yaml` - Understand team configurations
2. `03-templates/` - Explore all available template types
3. `05-workflows/team-collaboration.md` - Learn collaborative workflows

### For Integration Projects
Start with:
1. `04-programmatic-api/basic-usage.js` - Understand the API
2. `04-programmatic-api/custom-integration.js` - See integration patterns
3. `05-workflows/ci-cd-integration.yaml` - Learn CI/CD integration

## 🔧 Running the Examples

Each example directory contains its own README with specific instructions. Generally:

```bash
# Navigate to an example directory
cd examples/01-cli-usage

# Follow the README instructions in that directory
cat README.md

# Most examples can be run directly
npm run example
# or
node example-script.js
```

## 🛠️ Development Examples

If you're contributing to My Spec Kit or want to understand the internals:

- **Testing Patterns**: See `tests/` directory for test examples
- **Development Workflow**: Check the main README.md for development setup
- **Architecture Understanding**: Review the WARP.md file for project architecture

## 💡 Tips for Using Examples

1. **Start Small**: Begin with basic CLI examples before moving to advanced workflows
2. **Copy and Modify**: Use examples as templates for your own configurations
3. **Read the Comments**: Examples include detailed inline comments explaining each step
4. **Check Error Cases**: Many examples include error handling demonstrations
5. **Experiment**: Examples are safe to modify and experiment with

## 📖 Additional Resources

- **Main Documentation**: See the root README.md for complete documentation
- **API Reference**: Check the TypeScript types in `src/types/index.ts`
- **CLI Help**: Run `my-spec-kit --help` for command-line help
- **Configuration Schema**: See configuration examples for all available options

## 🤝 Contributing Examples

Found a useful pattern not covered in the examples? We welcome contributions!

1. Create a new example following the existing structure
2. Include a detailed README.md in your example directory
3. Add appropriate comments and error handling
4. Test your example thoroughly
5. Update this main examples README.md

## 🐛 Troubleshooting

If examples aren't working:

1. Ensure My Spec Kit is properly installed: `npm run build`
2. Check Node.js version compatibility (16+)
3. Verify file permissions in examples directory
4. See the main troubleshooting guide in the root README.md

---

**Happy spec writing!** 🚀