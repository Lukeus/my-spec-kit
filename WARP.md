# My Spec Kit - Warp AI Assistant Rules

## Project Context

This is **My Spec Kit**, a TypeScript-based wrapper application for GitHub's spec-kit toolkit. The project enables users to create personalized spec-driven development workflows with custom templates, configuration profiles, and an intuitive CLI interface.

### Project Goals
- Wrap GitHub's spec-kit with a user-friendly TypeScript interface
- Provide customizable specification templates and workflows
- Support multiple configuration profiles for different projects
- Offer both CLI and programmatic APIs
- Maintain high code quality and comprehensive documentation

## Architecture Overview

```
my-spec-kit/
├── src/
│   ├── cli/cli.ts              # Main CLI interface using Commander.js
│   ├── lib/SpecKitWrapper.ts   # Core wrapper for spec-kit functionality  
│   ├── config/ConfigManager.ts # Configuration and profile management
│   ├── types/index.ts          # TypeScript type definitions
│   └── index.ts               # Main library entry point
├── dist/                      # Compiled JavaScript output
├── .github/                   # GitHub configuration and Copilot instructions
└── templates/                 # Default specification templates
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
- **Configuration**: Profile and config management in `src/config/ConfigManager.ts`
- **Types**: Shared interfaces and types in `src/types/index.ts`
- **Templates**: Default templates in root `templates/` directory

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
- Use emoji and colors for visual feedback (✅ ❌ 🌱 ⚙️ 📝)
- Provide progress indicators for long operations
- Show helpful suggestions when commands fail
- Support both interactive and non-interactive modes
- Include comprehensive `--help` documentation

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

### Development Tools
- `typescript`: Language support - maintain strict configuration
- `eslint`: Code linting - fix all lint issues before commits
- `prettier`: Code formatting - run before all commits
- `jest`: Testing framework - write tests for all public APIs

## Testing Strategy (Future Implementation)

### Unit Tests
- Test all public methods in isolation
- Mock external dependencies (file system, child processes)
- Verify error conditions and edge cases
- Test TypeScript type safety and validation

### Integration Tests
- Test complete CLI workflows end-to-end
- Verify file operations and configuration management
- Test template processing and generation
- Validate cross-platform functionality

### Test Organization
```
tests/
├── unit/
│   ├── ConfigManager.test.ts
│   ├── SpecKitWrapper.test.ts
│   └── cli.test.ts
├── integration/
│   ├── full-workflow.test.ts
│   └── template-generation.test.ts
└── fixtures/
    ├── configs/
    └── templates/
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
1. Read this WARP.md file completely
2. Understand the existing architecture
3. Follow the established patterns and conventions
4. Write tests for new functionality
5. Update documentation as needed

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

**Remember**: This is a CLI tool that should feel natural and helpful to developers using spec-driven development workflows. Always prioritize user experience and code quality.