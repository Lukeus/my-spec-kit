# GitHub Copilot Instructions for My Spec Kit

## Project Overview

This is **My Spec Kit**, a TypeScript-based wrapper application for GitHub's spec-kit toolkit that enables custom spec-driven development workflows. The project provides a CLI interface and programmatic API for managing specification templates, configurations, and user profiles.

## Architecture & Structure

### Core Components
- **CLI Interface** (`src/cli/cli.ts`): Command-line interface using Commander.js
- **Main Library** (`src/index.ts`): Primary entry point and public API
- **Spec Kit Wrapper** (`src/lib/SpecKitWrapper.ts`): Core wrapper for spec-kit functionality
- **Configuration Manager** (`src/config/ConfigManager.ts`): Handles user configs and profiles
- **Type Definitions** (`src/types/index.ts`): Shared TypeScript interfaces and types

### Key Patterns
- **Error Handling**: Uses custom `SpecKitWrapperError` class for consistent error management
- **Configuration**: YAML-based configuration with Zod validation schemas
- **Templates**: Supports custom specification templates with variable substitution
- **Profiles**: Multiple configuration profiles for different projects/contexts

## Development Guidelines

### Code Style & Standards
- **TypeScript**: Strict mode enabled, prefer explicit types over `any`
- **Formatting**: Prettier with 100-character line width, single quotes, semicolons
- **Linting**: ESLint with TypeScript-specific rules
- **Import Style**: Use path aliases (`@/`, `@lib/`, etc.) defined in tsconfig.json
- **Error Handling**: Always use try/catch blocks and proper error types

### Naming Conventions
- **Files**: PascalCase for classes, kebab-case for utilities
- **Classes**: PascalCase (e.g., `ConfigManager`, `SpecKitWrapper`)
- **Interfaces**: PascalCase with descriptive names (e.g., `SpecGenerationOptions`)
- **Variables/Functions**: camelCase
- **Constants**: SCREAMING_SNAKE_CASE for module-level constants

### Best Practices
1. **Type Safety**: Always provide explicit return types for public methods
2. **Validation**: Use Zod schemas for runtime validation of external data
3. **Async/Await**: Prefer async/await over Promise chains
4. **Error Context**: Include relevant context in error messages and error objects
5. **Documentation**: Use JSDoc comments for public APIs
6. **Testing**: Write tests for all public methods and error scenarios

## API Design Patterns

### Method Signatures
```typescript
// Good: Explicit types, clear parameters
async generateSpec(templateId: string, variables: Record<string, any>, outputPath?: string): Promise<SpecGenerationResult>

// Bad: Implicit types, unclear parameters  
async generateSpec(template: any, vars: any, path: any): Promise<any>
```

### Error Handling
```typescript
// Consistent error throwing
throw new SpecKitWrapperError(
  `Template '${templateId}' not found`,
  'TEMPLATE_NOT_FOUND',
  { templateId, availableTemplates }
);
```

### Configuration Management
- Use Zod schemas for validation
- Support partial updates with deep merging
- Maintain backward compatibility
- Store configurations in YAML format

## CLI Development Guidelines

### Command Structure
- Use Commander.js framework
- Provide both short and long options
- Include helpful descriptions and examples
- Support interactive and non-interactive modes

### User Experience
- Use Chalk for colored output
- Provide clear success/error messages
- Show progress indicators for long operations
- Support `--help` for all commands and subcommands

### Interactive Features
- Use Inquirer.js for prompts
- Provide sensible defaults
- Validate input before processing
- Allow users to cancel operations gracefully

## Integration Guidelines

### Spec-Kit Integration
- Wrap spec-kit CLI calls with proper error handling
- Support environment variable configuration (`SPEC_KIT_PATH`)
- Handle spec-kit version compatibility
- Provide fallback behavior when spec-kit is not available

### Template Processing
- Support variable substitution with `{{variable}}` syntax
- Validate template variables against schema
- Support different output formats (markdown, YAML, JSON)
- Allow custom template locations and sources

## Testing Approach

### Unit Tests (when implementing)
- Test all public methods
- Mock external dependencies (file system, child processes)
- Test error conditions and edge cases
- Verify type safety and validation

### Integration Tests
- Test CLI commands end-to-end
- Verify file operations and configuration management
- Test template processing and generation
- Validate cross-platform compatibility

## Performance Considerations

- Cache configuration data when appropriate
- Use streaming for large file operations
- Minimize child process spawning
- Implement proper cleanup for temporary files

## Security Guidelines

- Sanitize all user input
- Validate file paths to prevent directory traversal
- Don't log sensitive information
- Use secure temporary file creation
- Validate configuration schemas strictly

## Dependencies Management

### Core Dependencies
- `commander`: CLI framework
- `inquirer`: Interactive prompts  
- `chalk`: Terminal colors
- `fs-extra`: Enhanced file operations
- `yaml`: YAML parsing/serialization
- `zod`: Runtime schema validation

### Development Dependencies
- `typescript`: Language support
- `eslint`: Code linting
- `prettier`: Code formatting
- `jest`: Testing framework (when added)

## Common Patterns to Follow

### Async Operations
```typescript
async someOperation(): Promise<ResultType> {
  try {
    const result = await this.performOperation();
    return { success: true, data: result };
  } catch (error) {
    throw new SpecKitWrapperError(
      `Operation failed: ${error}`,
      'OPERATION_ERROR',
      { originalError: error }
    );
  }
}
```

### Configuration Updates
```typescript
async updateConfig(updates: Partial<SpecKitConfig>): Promise<void> {
  if (!this.config) {
    await this.loadConfig();
  }
  
  this.config = { ...this.config, ...updates };
  this.config = SpecKitConfigSchema.parse(this.config);
  await this.saveConfig();
}
```

### CLI Command Implementation
```typescript
.command('command-name <required-param>')
.description('Clear description of what this command does')
.option('-o, --option <value>', 'Description of option')
.action(async (requiredParam, options) => {
  try {
    // Implementation
    console.log(chalk.green('✅ Success message'));
  } catch (error) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
});
```

## Quality Checklist

Before suggesting code changes, ensure:
- [ ] TypeScript compilation passes without errors
- [ ] ESLint rules are satisfied
- [ ] Prettier formatting is applied
- [ ] Error handling is comprehensive
- [ ] Type annotations are explicit
- [ ] JSDoc comments are provided for public APIs
- [ ] File operations use proper paths and error handling
- [ ] CLI commands provide helpful output and error messages

## Context Awareness

When working on this project, remember:
- This is a CLI tool that wraps GitHub's spec-kit
- Users may have different configuration profiles for different projects
- Templates should be flexible and support various specification types
- The tool should work offline (except for spec-kit integration)
- Configuration files are stored in the user's home directory
- Error messages should be actionable and user-friendly
