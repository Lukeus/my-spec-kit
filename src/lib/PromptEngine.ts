import * as fs from 'fs-extra';
import * as path from 'path';
import * as yaml from 'yaml';
import { AIPromptTemplate, ProjectContext, SpecKitWrapperError } from '../types';

/**
 * Engine for managing and processing AI prompt templates
 */
export class PromptEngine {
  private templates: Map<string, AIPromptTemplate> = new Map();
  private templatePaths: string[] = [];

  constructor(templatePaths?: string[]) {
    this.templatePaths = templatePaths || [];
  }

  /**
   * Load templates from configured paths
   */
  async loadTemplates(): Promise<void> {
    for (const templatePath of this.templatePaths) {
      await this.loadTemplatesFromPath(templatePath);
    }
  }

  /**
   * Load templates from a specific directory or file
   */
  async loadTemplatesFromPath(templatePath: string): Promise<void> {
    try {
      const stats = await fs.stat(templatePath);

      if (stats.isFile()) {
        await this.loadTemplateFile(templatePath);
      } else if (stats.isDirectory()) {
        await this.loadTemplatesFromDirectory(templatePath);
      }
    } catch (error) {
      throw new SpecKitWrapperError(
        `Failed to load templates from ${templatePath}: ${error}`,
        'TEMPLATE_LOAD_ERROR',
        { templatePath, error }
      );
    }
  }

  /**
   * Load templates from a directory
   */
  private async loadTemplatesFromDirectory(dirPath: string): Promise<void> {
    const files = await fs.readdir(dirPath);

    for (const file of files) {
      const filePath = path.join(dirPath, file);
      const stats = await fs.stat(filePath);

      if (stats.isFile() && this.isTemplateFile(file)) {
        await this.loadTemplateFile(filePath);
      } else if (stats.isDirectory()) {
        await this.loadTemplatesFromDirectory(filePath);
      }
    }
  }

  /**
   * Check if file is a template file
   */
  private isTemplateFile(filename: string): boolean {
    const ext = path.extname(filename).toLowerCase();
    return ['.yaml', '.yml', '.json', '.md'].includes(ext);
  }

  /**
   * Load a single template file
   */
  private async loadTemplateFile(filePath: string): Promise<void> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const ext = path.extname(filePath).toLowerCase();

      let template: AIPromptTemplate;

      if (ext === '.yaml' || ext === '.yml') {
        template = yaml.parse(content);
      } else if (ext === '.json') {
        template = JSON.parse(content);
      } else if (ext === '.md') {
        // For markdown files, try to extract YAML frontmatter
        template = this.parseMarkdownTemplate(content, filePath);
      } else {
        throw new SpecKitWrapperError(
          `Unsupported template file format: ${ext}`,
          'UNSUPPORTED_TEMPLATE_FORMAT',
          { filePath, extension: ext }
        );
      }

      // Validate template
      this.validateTemplate(template);

      this.templates.set(template.id, template);
    } catch (error) {
      throw new SpecKitWrapperError(
        `Failed to load template file ${filePath}: ${error}`,
        'TEMPLATE_FILE_ERROR',
        { filePath, error }
      );
    }
  }

  /**
   * Parse markdown template with YAML frontmatter
   */
  private parseMarkdownTemplate(content: string, filePath: string): AIPromptTemplate {
    const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
    const match = content.match(frontmatterRegex);

    if (!match) {
      // No frontmatter, create minimal template
      const filename = path.basename(filePath, path.extname(filePath));
      return {
        id: filename,
        name: filename,
        category: 'custom',
        template: content,
        variables: [],
      };
    }

    const frontmatter = yaml.parse(match[1]);
    const templateContent = match[2];

    return {
      ...frontmatter,
      template: templateContent,
    };
  }

  /**
   * Validate template structure
   */
  private validateTemplate(template: AIPromptTemplate): void {
    if (!template.id) {
      throw new SpecKitWrapperError(
        'Template missing required field: id',
        'TEMPLATE_VALIDATION_ERROR',
        { template }
      );
    }

    if (!template.name) {
      throw new SpecKitWrapperError(
        'Template missing required field: name',
        'TEMPLATE_VALIDATION_ERROR',
        { template }
      );
    }

    if (!template.template) {
      throw new SpecKitWrapperError(
        'Template missing required field: template',
        'TEMPLATE_VALIDATION_ERROR',
        { template }
      );
    }

    if (!template.category) {
      template.category = 'custom';
    }

    if (!template.variables) {
      template.variables = [];
    }
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): AIPromptTemplate {
    const template = this.templates.get(templateId);
    if (!template) {
      throw new SpecKitWrapperError(`Template not found: ${templateId}`, 'TEMPLATE_NOT_FOUND', {
        templateId,
        availableTemplates: this.getTemplateIds(),
      });
    }
    return template;
  }

  /**
   * Get all templates
   */
  getTemplates(): AIPromptTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Get template IDs
   */
  getTemplateIds(): string[] {
    return Array.from(this.templates.keys());
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: string): AIPromptTemplate[] {
    return this.getTemplates().filter((template) => template.category === category);
  }

  /**
   * Process template with variables and context
   */
  async processTemplate(
    templateId: string,
    variables: Record<string, any> = {},
    context?: ProjectContext
  ): Promise<string> {
    const template = this.getTemplate(templateId);

    // Merge default values with provided variables
    const mergedVariables = this.mergeDefaultValues(template, variables);

    // Validate required variables
    this.validateVariables(template, mergedVariables);

    // Start with the template content
    let processedContent = template.template;

    // Replace context variables first
    if (context) {
      processedContent = this.replaceContextVariables(processedContent, context);
    }

    // Replace user variables
    processedContent = this.replaceVariables(processedContent, mergedVariables);

    // Replace built-in variables
    processedContent = this.replaceBuiltInVariables(processedContent);

    return processedContent;
  }

  /**
   * Merge template default values with provided variables
   */
  private mergeDefaultValues(
    template: AIPromptTemplate,
    variables: Record<string, any>
  ): Record<string, any> {
    const merged = { ...variables };

    for (const variable of template.variables) {
      if (!(variable.name in merged) && variable.defaultValue !== undefined) {
        merged[variable.name] = variable.defaultValue;
      }
    }

    return merged;
  }

  /**
   * Validate that required variables are provided
   */
  private validateVariables(template: AIPromptTemplate, variables: Record<string, any>): void {
    const missing: string[] = [];

    for (const variable of template.variables) {
      if (variable.required && !(variable.name in variables)) {
        missing.push(variable.name);
      }
    }

    if (missing.length > 0) {
      throw new SpecKitWrapperError(
        `Missing required template variables: ${missing.join(', ')}`,
        'MISSING_TEMPLATE_VARIABLES',
        { templateId: template.id, missing, provided: Object.keys(variables) }
      );
    }
  }

  /**
   * Replace template variables
   */
  private replaceVariables(content: string, variables: Record<string, any>): string {
    return content.replace(/\{\{([^}]+)\}\}/g, (match, variableName) => {
      const trimmedName = variableName.trim();

      if (trimmedName in variables) {
        const value = variables[trimmedName];
        return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
      }

      // Return the original match if variable not found
      return match;
    });
  }

  /**
   * Replace context-specific variables
   */
  private replaceContextVariables(content: string, context: ProjectContext): string {
    const contextVariables: Record<string, string> = {
      PROJECT_PATH: context.projectPath,
      GIT_BRANCH: context.gitBranch || '',
      RECENT_FILES: context.recentFiles?.join(', ') || '',
      EXISTING_SPECS: context.existingSpecs?.join(', ') || '',
      PACKAGE_INFO: context.packageInfo ? JSON.stringify(context.packageInfo, null, 2) : '',
    };

    return this.replaceVariables(content, contextVariables);
  }

  /**
   * Replace built-in variables
   */
  private replaceBuiltInVariables(content: string): string {
    const builtInVariables: Record<string, string> = {
      CURRENT_DATE: new Date().toISOString().split('T')[0],
      CURRENT_TIME: new Date().toISOString(),
      CURRENT_TIMESTAMP: Date.now().toString(),
      USER: process.env.USER || process.env.USERNAME || 'user',
    };

    return this.replaceVariables(content, builtInVariables);
  }

  /**
   * Add a template programmatically
   */
  addTemplate(template: AIPromptTemplate): void {
    this.validateTemplate(template);
    this.templates.set(template.id, template);
  }

  /**
   * Remove a template
   */
  removeTemplate(templateId: string): boolean {
    return this.templates.delete(templateId);
  }

  /**
   * Clear all templates
   */
  clear(): void {
    this.templates.clear();
  }

  /**
   * Get template count
   */
  getTemplateCount(): number {
    return this.templates.size;
  }

  /**
   * Check if template exists
   */
  hasTemplate(templateId: string): boolean {
    return this.templates.has(templateId);
  }

  /**
   * Create default templates for common use cases
   */
  createDefaultTemplates(): void {
    const defaultTemplates: AIPromptTemplate[] = [
      {
        id: 'api-spec',
        name: 'API Specification',
        description: 'Generate API specification documentation',
        category: 'generation',
        template: `Create a comprehensive API specification for {{API_NAME}}.

API Details:
- Name: {{API_NAME}}
- Version: {{API_VERSION}}
- Base URL: {{BASE_URL}}
- Authentication: {{AUTH_TYPE}}

Endpoints to document:
{{ENDPOINTS}}

Please include:
1. Overview and purpose
2. Authentication details
3. Request/response schemas
4. Error handling
5. Rate limiting
6. Usage examples

Format the output as OpenAPI 3.0 specification in YAML format.`,
        variables: [
          { name: 'API_NAME', type: 'string', required: true, description: 'Name of the API' },
          { name: 'API_VERSION', type: 'string', required: true, description: 'API version' },
          {
            name: 'BASE_URL',
            type: 'string',
            required: false,
            description: 'Base URL for the API',
          },
          {
            name: 'AUTH_TYPE',
            type: 'string',
            required: false,
            description: 'Authentication method',
          },
          {
            name: 'ENDPOINTS',
            type: 'string',
            required: true,
            description: 'List of endpoints to document',
          },
        ],
      },
      {
        id: 'feature-spec',
        name: 'Feature Specification',
        description: 'Generate feature specification document',
        category: 'generation',
        template: `Create a detailed feature specification for {{FEATURE_NAME}}.

Feature Overview:
- Name: {{FEATURE_NAME}}
- Priority: {{PRIORITY}}
- Target Release: {{TARGET_RELEASE}}

Description:
{{FEATURE_DESCRIPTION}}

Acceptance Criteria:
{{ACCEPTANCE_CRITERIA}}

Please include:
1. Problem statement
2. Solution overview
3. User stories
4. Technical requirements
5. Implementation approach
6. Testing strategy
7. Dependencies and risks

Format the output as a structured markdown document.`,
        variables: [
          {
            name: 'FEATURE_NAME',
            type: 'string',
            required: true,
            description: 'Name of the feature',
          },
          { name: 'PRIORITY', type: 'string', required: false, description: 'Feature priority' },
          {
            name: 'TARGET_RELEASE',
            type: 'string',
            required: false,
            description: 'Target release version',
          },
          {
            name: 'FEATURE_DESCRIPTION',
            type: 'string',
            required: true,
            description: 'Feature description',
          },
          {
            name: 'ACCEPTANCE_CRITERIA',
            type: 'string',
            required: true,
            description: 'Acceptance criteria',
          },
        ],
      },
      {
        id: 'enhance-spec',
        name: 'Specification Enhancement',
        description: 'Enhance existing specification with AI suggestions',
        category: 'enhancement',
        template: `Review and enhance the following specification:

{{EXISTING_SPEC}}

Please provide:
1. Areas for improvement
2. Missing information that should be included
3. Clarity and structure suggestions
4. Technical accuracy review
5. Enhanced version with your improvements

Focus on making the specification more comprehensive, clear, and actionable while maintaining the original intent and structure.`,
        variables: [
          {
            name: 'EXISTING_SPEC',
            type: 'string',
            required: true,
            description: 'The existing specification to enhance',
          },
        ],
      },
      {
        id: 'validate-spec',
        name: 'Specification Validation',
        description: 'Validate specification completeness and quality',
        category: 'validation',
        template: `Validate the following specification for completeness and quality:

{{SPEC_CONTENT}}

Please check for:
1. Completeness - are all necessary sections included?
2. Clarity - is the specification easy to understand?
3. Technical accuracy - are technical details correct?
4. Consistency - is the terminology and format consistent?
5. Actionability - can this specification be implemented?

Provide a validation report with:
- Overall quality score (1-10)
- List of issues found
- Specific recommendations for improvement
- Missing sections or information`,
        variables: [
          {
            name: 'SPEC_CONTENT',
            type: 'string',
            required: true,
            description: 'The specification content to validate',
          },
        ],
      },
    ];

    for (const template of defaultTemplates) {
      this.addTemplate(template);
    }
  }
}
