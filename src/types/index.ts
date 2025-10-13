export interface SpecKitConfig {
  version: string;
  name: string;
  description?: string;
  author?: string;
  templates: SpecTemplate[];
  agents: AgentConfig[];
  workflows: WorkflowConfig[];
  settings: SpecKitSettings;
}

export interface SpecTemplate {
  id: string;
  name: string;
  description?: string;
  category: 'api' | 'feature' | 'prd' | 'technical' | 'custom';
  templatePath: string;
  variables: TemplateVariable[];
  outputFormat: 'markdown' | 'yaml' | 'json';
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  required: boolean;
  defaultValue?: any;
  validation?: ValidationRule;
}

export interface ValidationRule {
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  enum?: string[];
}

export interface AgentConfig {
  id: string;
  name: string;
  type: 'github-copilot' | 'openai' | 'anthropic' | 'azure-openai' | 'custom';
  apiKey?: string;
  model?: string;
  settings: Record<string, any>;
  enabled: boolean;
}

export interface WorkflowConfig {
  id: string;
  name: string;
  description?: string;
  steps: WorkflowStep[];
  triggers: WorkflowTrigger[];
  enabled: boolean;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: 'template' | 'command' | 'validation' | 'agent';
  config: Record<string, any>;
  dependencies?: string[];
}

export interface WorkflowTrigger {
  type: 'manual' | 'file-change' | 'git-hook' | 'schedule';
  config: Record<string, any>;
}

export interface SpecKitSettings {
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

export interface SpecGenerationOptions {
  templateId: string;
  variables: Record<string, any>;
  outputPath?: string;
  agentId?: string;
  validate?: boolean;
}

export interface SpecGenerationResult {
  success: boolean;
  outputPath?: string;
  content?: string;
  errors?: string[];
  warnings?: string[];
}

export interface ProjectSyncOptions {
  dryRun?: boolean;
}

export type ProjectSyncConfigChange = 'none' | 'updated' | 'would-update';

export interface ProjectSyncResult {
  dryRun: boolean;
  existing: string[];
  created: string[];
  pending: string[];
  configChange: ProjectSyncConfigChange;
}

export type DoctorCheckStatus = 'pass' | 'fail' | 'warn';

export type DoctorCheckCategory =
  | 'environment'
  | 'configuration'
  | 'output'
  | 'template'
  | 'profile';

export interface DoctorCheckResult {
  id: string;
  name: string;
  category: DoctorCheckCategory;
  status: DoctorCheckStatus;
  message: string;
  remediation?: string;
  context?: Record<string, any>;
}

export interface DoctorReportSummary {
  total: number;
  passed: number;
  failed: number;
  warnings: number;
}

export interface DoctorReport {
  generatedAt: string;
  summary: DoctorReportSummary;
  checks: DoctorCheckResult[];
}

export interface UserConfigProfile {
  id: string;
  name: string;
  description?: string;
  configPath: string;
  isDefault: boolean;
  lastModified: Date;
}

export interface CLICommand {
  name: string;
  description: string;
  options: CLIOption[];
  action: (...args: any[]) => Promise<void>;
}

export interface CLIOption {
  flags: string;
  description: string;
  defaultValue?: any;
  required?: boolean;
}

export class SpecKitWrapperError extends Error {
  code: string;
  context?: Record<string, any>;
  remediation?: string;

  constructor(
    message: string,
    code: string,
    context?: Record<string, any>,
    remediation?: string
  ) {
    super(message);
    this.name = 'SpecKitWrapperError';
    this.code = code;
    this.context = context;
    this.remediation = remediation;
  }
}

// Azure OpenAI Integration Types
export interface AzureOpenAIConfig {
  endpoint: string;
  apiKey: string;
  deploymentName: string;
  apiVersion: string;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  systemPrompt?: string;
}

export interface AIPromptTemplate {
  id: string;
  name: string;
  description?: string;
  category: 'generation' | 'enhancement' | 'validation' | 'custom';
  template: string;
  variables: TemplateVariable[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AIResponse {
  id: string;
  content: string;
  tokensUsed: TokenUsage;
  model: string;
  finishReason: 'stop' | 'length' | 'content_filter' | 'error';
  generatedAt: Date;
  promptTemplate?: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost?: number;
}

export interface AIGenerationRequest {
  prompt: string;
  templateId?: string;
  variables?: Record<string, any>;
  agentId?: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
  context?: ProjectContext;
}

export interface AIGenerationResult {
  success: boolean;
  response?: AIResponse;
  error?: SpecKitWrapperError;
  warnings?: string[];
}

export interface ProjectContext {
  projectPath: string;
  gitBranch?: string;
  recentFiles?: string[];
  existingSpecs?: string[];
  packageInfo?: Record<string, any>;
}

export interface AIAgentCapabilities {
  supportsStreaming: boolean;
  supportsSystemPrompts: boolean;
  supportsContextWindow: boolean;
  supportsToolCalls: boolean;
  maxContextTokens: number;
  maxTokensPerRequest: number;
  supportedFormats: ('markdown' | 'yaml' | 'json' | 'text')[];
}

export interface AIAgentStatus {
  agentId: string;
  isAvailable: boolean;
  lastChecked: Date;
  error?: string;
  capabilities: AIAgentCapabilities;
}

export interface ContextWindow {
  maxTokens: number;
  currentTokens: number;
  chunks: ContextChunk[];
  isOptimized: boolean;
}

export interface ContextChunk {
  id: string;
  content: string;
  tokens: number;
  priority: 'high' | 'medium' | 'low';
  type: 'system' | 'template' | 'project' | 'user';
}

export interface AIUsageStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  averageTokensPerRequest: number;
  requestsByAgent: Record<string, number>;
  lastReset: Date;
}

export interface AIConfigurationOptions {
  defaultAgent?: string;
  costLimit?: number;
  usageTracking: boolean;
  contextOptimization: boolean;
  cacheResponses: boolean;
  maxCachedResponses: number;
}
