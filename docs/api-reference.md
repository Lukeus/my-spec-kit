# API Reference

This document provides a comprehensive reference for My Spec Kit's programmatic API.

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Core Classes](#core-classes)
  - [MySpecKit](#myspeckit)
  - [ConfigManager](#configmanager)
  - [SpecKitWrapper](#speckitwrapper)
- [Interfaces and Types](#interfaces-and-types)
- [Error Handling](#error-handling)
- [Examples](#examples)

## Installation

```bash
npm install my-spec-kit
```

## Quick Start

```typescript
import { MySpecKit } from 'my-spec-kit';

// Initialize
const specKit = new MySpecKit();
await specKit.initialize({
  name: 'My Project Kit',
  description: 'Custom spec kit for my project'
});

// Generate a specification
const result = await specKit.generateSpec('basic-feature', {
  featureName: 'User Dashboard',
  description: 'Dashboard for user management',
  priority: 'high'
});

console.log(result.success ? 'Success!' : 'Failed');
```

## Core Classes

### MySpecKit

The main class for interacting with My Spec Kit programmatically.

#### Constructor

```typescript
new MySpecKit(configPath?: string)
```

**Parameters:**
- `configPath` (optional): Path to configuration file. Defaults to `~/.my-spec-kit/config.yaml`

#### Methods

##### initialize(options?: InitOptions): Promise<void>

Initialize the spec kit with optional configuration.

```typescript
interface InitOptions {
  name?: string;
  description?: string;
  author?: string;
}
```

**Example:**
```typescript
await specKit.initialize({
  name: 'My Project Kit',
  description: 'Custom specification toolkit',
  author: 'developer@example.com'
});
```

##### generateSpec(templateId: string, variables: Record<string, any>, outputPath?: string): Promise<SpecGenerationResult>

Generate a specification using a template.

**Parameters:**
- `templateId`: ID of the template to use
- `variables`: Key-value pairs for template variables
- `outputPath` (optional): Where to save the generated specification

**Returns:** Promise<[SpecGenerationResult](#specgenerationresult)>

**Example:**
```typescript
const result = await specKit.generateSpec('basic-feature', {
  featureName: 'User Authentication',
  description: 'OAuth2 authentication system',
  priority: 'critical'
}, './specs/auth.md');

if (result.success) {
  console.log(`Generated: ${result.outputPath}`);
} else {
  console.error('Errors:', result.errors);
}
```

##### listTemplates(): Promise<SpecTemplate[]>

Get all available templates.

**Returns:** Promise<[SpecTemplate](#spectemplate)[]>

**Example:**
```typescript
const templates = await specKit.listTemplates();
templates.forEach(template => {
  console.log(`${template.id}: ${template.name} (${template.category})`);
});
```

##### getConfig(): SpecKitConfig | null

Get the current configuration.

**Returns:** [SpecKitConfig](#speckitconfig) | null

**Example:**
```typescript
const config = specKit.getConfig();
if (config) {
  console.log(`Configuration: ${config.name}`);
  console.log(`Templates: ${config.templates.length}`);
}
```

##### addTemplate(template: SpecTemplate): Promise<void>

Add a new template to the configuration.

**Parameters:**
- `template`: The template definition

**Example:**
```typescript
await specKit.addTemplate({
  id: 'custom-template',
  name: 'Custom Template',
  description: 'My custom specification template',
  category: 'custom',
  templatePath: './templates/custom.md',
  outputFormat: 'markdown',
  variables: [
    {
      name: 'title',
      type: 'string',
      required: true,
      description: 'Title of the specification'
    }
  ]
});
```

##### removeTemplate(templateId: string): Promise<void>

Remove a template from the configuration.

**Parameters:**
- `templateId`: ID of the template to remove

**Example:**
```typescript
await specKit.removeTemplate('old-template');
```

### ConfigManager

Handles configuration file management and validation.

#### Constructor

```typescript
new ConfigManager(configPath?: string)
```

#### Methods

##### loadConfig(): Promise<SpecKitConfig>

Load configuration from file.

##### saveConfig(config: SpecKitConfig): Promise<void>

Save configuration to file.

##### updateConfig(updates: Partial<SpecKitConfig>): Promise<void>

Update existing configuration with partial updates.

##### getDefaultConfig(): SpecKitConfig

Get default configuration structure.

### SpecKitWrapper

Low-level wrapper for GitHub's spec-kit CLI tool.

#### Methods

##### generateSpec(options: SpecGenerationOptions): Promise<SpecGenerationResult>

Generate specification using spec-kit.

##### addTemplate(template: SpecTemplate): Promise<void>

Add template to wrapper.

##### removeTemplate(templateId: string): Promise<void>

Remove template from wrapper.

## Interfaces and Types

### SpecKitConfig

Main configuration interface.

```typescript
interface SpecKitConfig {
  version: string;
  name: string;
  description?: string;
  author?: string;
  templates: SpecTemplate[];
  agents: AgentConfig[];
  workflows: WorkflowConfig[];
  settings: SpecKitSettings;
}
```

### SpecTemplate

Template definition interface.

```typescript
interface SpecTemplate {
  id: string;
  name: string;
  description?: string;
  category: 'api' | 'feature' | 'prd' | 'technical' | 'custom';
  templatePath: string;
  variables: TemplateVariable[];
  outputFormat: 'markdown' | 'yaml' | 'json';
}
```

### TemplateVariable

Template variable definition.

```typescript
interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  required: boolean;
  defaultValue?: any;
  validation?: ValidationRule;
}
```

### ValidationRule

Validation rules for template variables.

```typescript
interface ValidationRule {
  pattern?: string;          // Regex pattern for strings
  minLength?: number;        // Minimum string length
  maxLength?: number;        // Maximum string length
  min?: number;             // Minimum number value
  max?: number;             // Maximum number value
  enum?: string[];          // Allowed values
}
```

### SpecGenerationResult

Result of specification generation.

```typescript
interface SpecGenerationResult {
  success: boolean;
  outputPath?: string;       // Path where spec was saved
  content?: string;          // Generated content
  errors?: string[];         // Error messages
  warnings?: string[];       // Warning messages
}
```

### SpecGenerationOptions

Options for specification generation.

```typescript
interface SpecGenerationOptions {
  templateId: string;
  variables: Record<string, any>;
  outputPath?: string;
  agentId?: string;
  validate?: boolean;
}
```

### AgentConfig

AI agent configuration.

```typescript
interface AgentConfig {
  id: string;
  name: string;
  type: 'github-copilot' | 'openai' | 'anthropic' | 'custom';
  apiKey?: string;
  model?: string;
  settings: Record<string, any>;
  enabled: boolean;
}
```

### WorkflowConfig

Workflow configuration for automated processes.

```typescript
interface WorkflowConfig {
  id: string;
  name: string;
  description?: string;
  steps: WorkflowStep[];
  triggers: WorkflowTrigger[];
  enabled: boolean;
}
```

### SpecKitSettings

Global settings for the toolkit.

```typescript
interface SpecKitSettings {
  outputDirectory: string;
  defaultAgent?: string;
  autoSave: boolean;
  validation: {
    enabled: boolean;
    strict: boolean;
  };
  integrations: {
    git: boolean;
    github: boolean;
    vscode: boolean;
  };
}
```

## Error Handling

My Spec Kit uses custom error classes for better error handling.

### SpecKitWrapperError

Main error class for spec kit operations.

```typescript
class SpecKitWrapperError extends Error {
  code: string;
  context?: Record<string, any>;
}
```

**Error Codes:**
- `INIT_ERROR`: Initialization failed
- `CONFIG_ERROR`: Configuration issue
- `TEMPLATE_NOT_FOUND`: Template doesn't exist
- `TEMPLATE_FILE_NOT_FOUND`: Template file missing
- `VALIDATION_ERROR`: Variable validation failed
- `DUPLICATE_TEMPLATE`: Template ID already exists

**Example:**
```typescript
try {
  await specKit.generateSpec('invalid-template', {});
} catch (error) {
  if (error instanceof SpecKitWrapperError) {
    console.log(`Error Code: ${error.code}`);
    console.log(`Message: ${error.message}`);
    if (error.context) {
      console.log('Context:', error.context);
    }
  }
}
```

### Best Practices for Error Handling

1. **Always use try-catch blocks** around async operations
2. **Check result.success** before accessing result data
3. **Log error details** for debugging
4. **Provide user-friendly messages** in applications

```typescript
async function safeGeneration(specKit: MySpecKit, templateId: string, variables: any) {
  try {
    const result = await specKit.generateSpec(templateId, variables);
    
    if (result.success) {
      return { success: true, path: result.outputPath };
    } else {
      return { 
        success: false, 
        message: `Generation failed: ${result.errors?.join(', ')}` 
      };
    }
  } catch (error) {
    return { 
      success: false, 
      message: `Unexpected error: ${error.message}` 
    };
  }
}
```

## Examples

### Basic Usage
```typescript
import { MySpecKit } from 'my-spec-kit';

const specKit = new MySpecKit();
await specKit.initialize({
  name: 'My Project Kit'
});

const result = await specKit.generateSpec('basic-feature', {
  featureName: 'New Feature',
  description: 'Feature description',
  priority: 'medium'
});
```

### Custom Configuration Path
```typescript
const specKit = new MySpecKit('./custom-config.yaml');
await specKit.initialize();
```

### Batch Processing
```typescript
const templates = ['basic-feature', 'api-spec', 'tech-doc'];
const results = [];

for (const templateId of templates) {
  const result = await specKit.generateSpec(templateId, variables);
  results.push(result);
}

const successful = results.filter(r => r.success).length;
console.log(`Generated ${successful}/${results.length} specifications`);
```

### Template Management
```typescript
// Add custom template
await specKit.addTemplate({
  id: 'meeting-notes',
  name: 'Meeting Notes',
  category: 'custom',
  templatePath: './templates/meeting.md',
  outputFormat: 'markdown',
  variables: [
    { name: 'title', type: 'string', required: true },
    { name: 'date', type: 'string', required: true }
  ]
});

// List all templates
const templates = await specKit.listTemplates();
console.log('Available templates:', templates.map(t => t.id));

// Remove template
await specKit.removeTemplate('meeting-notes');
```

### Configuration Management
```typescript
// Get current config
const config = specKit.getConfig();
console.log(`Current config: ${config?.name}`);

// Update settings
if (config) {
  config.settings.outputDirectory = './new-output';
  await specKit.updateConfig(config);
}
```

## TypeScript Support

My Spec Kit is built with TypeScript and provides full type definitions. Import types as needed:

```typescript
import { 
  MySpecKit, 
  SpecTemplate, 
  SpecKitConfig,
  SpecGenerationResult 
} from 'my-spec-kit';
```

## Async/Await Pattern

All API methods are async and should be used with async/await or Promise chains:

```typescript
// Async/await (recommended)
async function example() {
  const result = await specKit.generateSpec('template', {});
  return result;
}

// Promise chain
specKit.generateSpec('template', {})
  .then(result => console.log(result))
  .catch(error => console.error(error));
```