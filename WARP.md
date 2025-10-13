# My Spec Kit - Warp AI Assistant Rules

## Project Context

This is **My Spec Kit**, a TypeScript-based wrapper application for GitHub's spec-kit toolkit. The project enables users to create personalized spec-driven development workflows with custom templates, configuration profiles, an intuitive CLI interface, and AI-powered specification generation.

**IMPORTANT**: All development must adhere to the project constitution defined in `.specify/memory/constitution.md`. This document provides the foundational principles and operational standards that guide all architectural and implementation decisions.

### Project Goals
- Wrap GitHub's spec-kit with a user-friendly TypeScript interface
- Provide AI-enhanced specification generation via Azure OpenAI integration
- Support customizable specification templates and workflows
- Support multiple configuration profiles for different projects
- Offer both CLI and programmatic APIs with AI capabilities
- Maintain high code quality and comprehensive documentation
- Enable extensible AI agent architecture for multiple providers

## Architecture Overview

```
my-spec-kit/
├── src/
│   ├── cli/cli.ts                    # Main CLI interface using Commander.js
│   ├── lib/
│   │   ├── SpecKitWrapper.ts         # Core wrapper for spec-kit functionality
│   │   ├── AIAgentManager.ts         # AI agent orchestration and management
│   │   ├── AzureOpenAIService.ts     # Azure OpenAI API integration
│   │   ├── PromptEngine.ts           # AI prompt template management
│   │   ├── ascii-art.ts              # CLI branding and visual feedback
│   │   └── EnvironmentValidator.ts   # System requirements validation
│   ├── config/ConfigManager.ts       # Configuration and profile management
│   ├── types/index.ts                # TypeScript type definitions
│   └── index.ts                     # Main library entry point
├── dist/                            # Compiled JavaScript output
├── tests/                           # Comprehensive test suite
│   ├── unit/                        # Unit tests with 100% coverage
│   └── integration/                 # End-to-end CLI tests
├── .specify/memory/                 # Project memory and constitution
├── .github/                         # GitHub configuration and Copilot instructions
└── templates/                       # Default specification templates
```

## Development Rules & Guidelines

### Code Quality Standards
- **TypeScript**: Always use strict typing, avoid `any` types
- **Error Handling**: Use custom `SpecKitWrapperError` class consistently
- **Async/Await**: Prefer async/await over Promise chains
- **Documentation**: Provide JSDoc comments for all public APIs
- **Testing**: Write comprehensive tests for all functionality (when implementing)

### Architecture Principles
1. **Separation of Concerns**: Keep CLI, library, and configuration logic separate
2. **Type Safety**: Leverage TypeScript's type system for compile-time safety
3. **Configuration Validation**: Use Zod schemas for runtime validation
4. **Error Context**: Always provide meaningful error messages with context
5. **User Experience**: Prioritize clear, helpful CLI output and error messages

### File Organization
- **CLI Commands**: Add new commands to `src/cli/cli.ts`
- **Core Logic**: Business logic goes in `src/lib/SpecKitWrapper.ts`
- **AI Services**: AI integration in `src/lib/AzureOpenAIService.ts` and `src/lib/AIAgentManager.ts`
- **Prompt Management**: AI templates and processing in `src/lib/PromptEngine.ts`
- **Configuration**: Profile and config management in `src/config/ConfigManager.ts`
- **Types**: Shared interfaces and types in `src/types/index.ts`
- **Templates**: Default templates in root `templates/` directory
- **Tests**: Comprehensive unit and integration tests in `tests/`

### Code Style Preferences
- **Line Length**: Maximum 100 characters (configured in Prettier)
- **Quotes**: Single quotes for strings, double quotes in JSON
- **Semicolons**: Always use semicolons
- **Indentation**: 2 spaces, no tabs
- **Imports**: Group and sort imports logically
- **Naming**: camelCase for variables/functions, PascalCase for classes/interfaces

## CLI Design Patterns

### Command Structure
```typescript
program
  .command('command-name <required>')
  .description('Clear description of functionality')
  .option('-s, --short <value>', 'Short option with description')
  .option('--long-option', 'Boolean flag description')
  .action(async (required, options) => {
    try {
      // Implementation with proper error handling
      console.log(chalk.green('✅ Success message'));
    } catch (error) {
      console.error(chalk.red('❌ Error:'), error.message);
      process.exit(1);
    }
  });
```

### User Experience Guidelines
- Use emoji and colors for visual feedback (✅ ❌ 🌱 ⚙️ 📝 🤖)
- Provide progress indicators for long operations, especially AI generation
- Show helpful suggestions when commands fail
- Support both interactive and non-interactive modes
- Include comprehensive `--help` documentation
- Display AI generation progress with clear status indicators
- Provide cost estimates and usage tracking for AI operations

## AI Integration Architecture

### AI Service Principles
- **Extensible Design**: Support multiple AI providers (Azure OpenAI, OpenAI, Anthropic, etc.)
- **Graceful Degradation**: Core functionality works without AI services
- **Cost Awareness**: Track usage, estimate costs, implement caching
- **Security First**: Never log API keys, sanitize inputs/outputs
- **Health Monitoring**: Regular health checks and status reporting

### Agent Management Pattern
```typescript
// Register AI agents with proper configuration
const agentConfig: AgentConfig = {
  id: 'azure-openai-prod',
  name: 'Azure OpenAI Production',
  type: 'azure-openai',
  enabled: true,
  settings: {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT,
    apiKey: process.env.AZURE_OPENAI_KEY,
    deploymentName: 'gpt-4',
    maxTokens: 2000,
    temperature: 0.7,
  },
};

await aiManager.registerAgent(agentConfig);
```

### AI Service Requirements
- **Initialization**: Async initialization with health checks
- **Response Caching**: Implement caching to reduce API costs
- **Usage Tracking**: Monitor tokens, requests, and costs
- **Error Handling**: Comprehensive error handling with context
- **Configuration**: Support dynamic configuration updates
- **Status Reporting**: Real-time availability and capability reporting

### Prompt Engineering Standards
- **Template Variables**: Support strongly-typed variable substitution
- **Context Injection**: Include project context (git branch, recent files, etc.)
- **Format Support**: Generate markdown, YAML, JSON specifications
- **Validation**: Validate generated content before file operations
- **Versioning**: Support prompt template versioning and migration

### AI CLI Commands
```bash
# Configure AI agents
my-spec-kit ai configure --provider azure-openai

# Generate specifications with AI
my-spec-kit ai generate --template api-spec --context auto

# Check AI service health
my-spec-kit ai status

# View usage statistics
my-spec-kit ai usage --agent azure-openai-prod
```

## Configuration Management

### Configuration Structure
- **YAML Format**: Human-readable configuration files
- **Schema Validation**: Use Zod for runtime validation
- **Profile Support**: Multiple named configurations
- **Default Fallbacks**: Sensible defaults for all settings
- **User Directory**: Store configs in `~/.my-spec-kit/`

### Template System
- **Variable Substitution**: Support `{{variable}}` syntax
- **Type Validation**: Validate template variables
- **Multiple Formats**: Support Markdown, YAML, JSON output
- **Custom Templates**: Allow user-defined templates
- **Categories**: Organize templates by type (feature, api, prd, etc.)

## Integration Patterns

### Spec-Kit Wrapper
- **Process Spawning**: Use Node.js `spawn` for spec-kit CLI calls
- **Error Handling**: Capture and interpret spec-kit errors
- **Environment Support**: Respect `SPEC_KIT_PATH` environment variable
- **Fallback Behavior**: Graceful degradation when spec-kit unavailable
- **Version Compatibility**: Handle different spec-kit versions

### File System Operations
- **Path Safety**: Always validate and sanitize file paths
- **Atomic Operations**: Use temporary files for safe writes
- **Permission Handling**: Check and handle file permissions
- **Cross-Platform**: Support Windows, macOS, and Linux paths
- **Cleanup**: Always clean up temporary files

## Specific Implementation Rules

### Error Handling Pattern
```typescript
try {
  const result = await operation();
  return { success: true, data: result };
} catch (error) {
  throw new SpecKitWrapperError(
    `Operation failed: ${error}`,
    'OPERATION_ERROR',
    { context: relevantContext }
  );
}
```

### Configuration Updates
```typescript
async updateConfig(updates: Partial<SpecKitConfig>): Promise<void> {
  if (!this.config) await this.loadConfig();
  this.config = { ...this.config, ...updates };
  this.config = SpecKitConfigSchema.parse(this.config);
  await this.saveConfig();
}
```

### CLI Output Standards
- **Success**: Green checkmark (✅) + descriptive message
- **Errors**: Red X (❌) + clear error description
- **Info**: Blue info icon (ℹ️) + helpful information
- **Warnings**: Yellow warning (⚠️) + warning message

## Dependencies & Tools

### Core Dependencies
- `commander`: CLI framework - use for all command definitions
- `inquirer`: Interactive prompts - use for user input
- `chalk`: Terminal colors - use for all colored output
- `fs-extra`: File operations - use instead of native fs
- `yaml`: YAML processing - use for configuration files
- `zod`: Schema validation - use for all data validation

### AI Integration Dependencies
- `@azure/openai`: Azure OpenAI API client - primary AI service integration
- `@azure/identity`: Azure authentication - secure credential management
- `tiktoken`: Token counting - accurate usage tracking and cost estimation
- `natural`: Natural language processing - text analysis and processing

### Development Tools
- `typescript`: Language support - maintain strict configuration
- `eslint`: Code linting - fix all lint issues before commits
- `prettier`: Code formatting - run before all commits
- `jest`: Testing framework - write tests for all public APIs

## Testing Strategy (Implemented with 100% Coverage)

### Unit Tests
- Test all public methods in isolation with 100% coverage requirement
- Mock external dependencies (file system, child processes, AI APIs)
- Verify error conditions and edge cases, especially for AI services
- Test TypeScript type safety and validation
- **AI Service Testing**: Comprehensive mocking of AI API responses
- **Agent Configuration**: Test all agent types and configuration validation
- **Prompt Processing**: Test template variable substitution and validation

### Integration Tests
- Test complete CLI workflows end-to-end
- Verify file operations and configuration management
- Test template processing and AI-powered generation
- Validate cross-platform functionality
- **AI Integration**: Test AI command flows with mocked services
- **Error Scenarios**: Test AI service failures and fallback behavior

### Test Organization
```
tests/
├── unit/                          # 100% coverage unit tests
│   ├── ConfigManager.test.ts       # Core configuration tests
│   ├── ConfigManagerAI.test.ts     # AI configuration tests
│   ├── SpecKitWrapper.test.ts      # Core wrapper tests
│   ├── AzureOpenAIService.test.ts  # AI service tests
│   ├── AIAgentManager.test.ts      # Agent management tests
│   ├── PromptEngine.test.ts        # Prompt template tests
│   ├── ASCIIArt.test.ts           # CLI branding tests
│   ├── EnvironmentValidator.test.ts # System validation tests
│   └── types.test.ts              # Type definition tests
├── integration/                  # End-to-end workflow tests
│   └── cli.test.ts                # Complete CLI integration
└── fixtures/                    # Test data and mocks
    ├── configs/                   # Sample configurations
    └── templates/                 # Test templates
```

## Deployment & Distribution

### Build Process
1. Clean previous builds (`npm run clean`)
2. Compile TypeScript (`npm run build`)
3. Run linting (`npm run lint`)
4. Format code (`npm run format`)
5. Run tests (when implemented)

### Release Checklist
- [ ] All tests pass
- [ ] No linting errors
- [ ] Documentation updated
- [ ] Version bumped in package.json
- [ ] CHANGELOG.md updated
- [ ] Git tags created

## Troubleshooting Guide

### Common Issues
1. **"Command not found"**: Install globally or use npx
2. **"Template not found"**: Check template ID and configuration
3. **"Permission denied"**: Verify file permissions in config directory
4. **"Spec-kit not available"**: Ensure spec-kit is installed and in PATH

### Debug Information
- Configuration location: `~/.my-spec-kit/`
- Log level: Set `DEBUG=my-spec-kit:*` for verbose output
- Build output: Check `dist/` directory for compiled files
- Template paths: Verify template file locations and permissions

## Future Enhancements

### Planned Features
- [ ] Template marketplace and sharing
- [ ] Workflow automation and triggers
- [ ] VS Code extension integration
- [ ] GitHub Actions integration
- [ ] Cloud configuration sync
- [ ] Team collaboration features
- [ ] Usage analytics and insights

### Technical Debt
- [ ] Add comprehensive test suite
- [ ] Implement proper logging system
- [ ] Add configuration migration support
- [ ] Optimize performance for large template collections
- [ ] Add plugin system for extensibility

## Contribution Guidelines

### Before Making Changes
1. **Read the Constitution**: Review `.specify/memory/constitution.md` for foundational principles
2. Read this WARP.md file completely
3. Understand the existing architecture, especially AI integration patterns
4. Follow the established patterns and conventions
5. Write comprehensive tests for new functionality (100% coverage for AI services)
6. Update documentation as needed
7. Ensure AI features include proper error handling and fallback behavior

### Code Review Checklist
- [ ] TypeScript compilation successful
- [ ] All ESLint rules satisfied
- [ ] Prettier formatting applied
- [ ] Error handling comprehensive
- [ ] User experience considered
- [ ] Documentation updated
- [ ] Tests written and passing

## Contact & Support

For questions about this project's architecture, patterns, or conventions:
- Review the comprehensive README.md
- Check GitHub issues for similar questions
- Follow the patterns established in existing code
- Consult the GitHub Copilot instructions in `.github/copilot-instructions.md`

---

**Remember**: This is an AI-enhanced CLI tool that should feel natural and helpful to developers using spec-driven development workflows. Always prioritize user experience, code quality, and responsible AI integration. AI features should enhance rather than replace core functionality, with clear cost transparency and graceful degradation when AI services are unavailable.

**Constitution Compliance**: All development must align with the principles and standards defined in `.specify/memory/constitution.md`. When in doubt, refer to the constitution for architectural guidance.
