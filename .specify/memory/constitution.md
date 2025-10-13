# My Spec Kit Constitution

## Core Principles

### I. Spec-Driven Separation
Every capability starts as a clear spec-kit wrapper module with strict boundaries between CLI, core
logic, configuration, AI services, and types so each layer stays independently testable and maintainable.
AI integration must follow the same architectural patterns as core functionality.

### II. User-Centered CLI Experience
CLI commands must be task-focused, offer complete help text, pair emojis with Chalk colors, and
support both scripted and interactive flows without sacrificing actionable messaging. AI-powered
features should feel natural and provide clear feedback about generation progress and results.

### III. Type Safety And Validation
All public APIs expose explicit TypeScript signatures, rely on strict mode, and validate external
inputs with Zod before use to keep runtime behavior predictable. AI agent configurations and
responses must be strictly typed and validated.

### IV. Context-Rich Error Handling
Errors surface through SpecKitWrapperError with descriptive codes and context payloads so callers can
recover gracefully and diagnose failures quickly. AI service failures must provide actionable
diagnostic information and fallback options.

### V. Testable And Documented Delivery
Public features require JSDoc, future-facing tests, and alignment with linting and formatting guards
to keep the toolkit understandable and regression-resistant. AI services must have comprehensive
unit tests with 100% coverage and proper mocking strategies.

### VI. AI Integration Standards
AI capabilities enhance but never replace core functionality. All AI services must support health
checks, usage tracking, caching, and graceful degradation. Agent configurations must be validated
and multiple AI providers should be architecturally supported.

## Operational Standards
- Use the prescribed dependency stack (commander, inquirer, chalk, fs-extra, yaml, zod) and prefer
	async/await for clarity and composability. AI integrations add @azure/openai, tiktoken, and
	natural for language processing.
- Store user configuration in YAML under `~/.my-spec-kit/`, sanitize paths, and honor
	`SPEC_KIT_PATH` when invoking upstream tooling. AI agent credentials must be stored securely
	and never logged in plain text.
- Enforce security hygiene: never log sensitive data, validate template variables, clean up
	temporary assets, and sanitize AI-generated content before file operations.
- Keep performance practical by caching configs when safe, streaming large I/O, avoiding excess
	child processes, and implementing response caching for AI services to minimize API costs.
- AI services must implement usage tracking, cost estimation, and configurable rate limiting
	to prevent unexpected charges and service disruptions.

## Development Workflow
- Maintain separation of concerns: CLI definitions live in `src/cli/cli.ts`, core wrapper logic in
	`src/lib/SpecKitWrapper.ts`, configuration handling in `src/config/ConfigManager.ts`, AI services
	in `src/lib/AzureOpenAIService.ts` and `src/lib/AIAgentManager.ts`, prompt management in
	`src/lib/PromptEngine.ts`, and shared contracts in `src/types/index.ts`.
- Apply the quality checklist before changes land: TypeScript build, ESLint, Prettier, error
	handling audits, comprehensive test coverage (especially for AI services), and documentation
	expectations.
- Follow test-first intent by covering public behaviors and error scenarios, mocking external
	services (including AI APIs) while keeping integration coverage for end-to-end CLI flows.
	AI services require 100% test coverage with proper mocking strategies.
- Prioritize developer UX in reviews by scrutinizing messaging, interactive defaults, fallbacks
	when spec-kit is unavailable, and clear AI generation progress indicators.
- AI features must include placeholder implementations during development to maintain functionality
	while real integrations are being built.

## Governance
This constitution guides all design and review discussions. Proposed amendments require consensus
from maintainers, supporting documentation in the repository, and a migration or communication plan
before adoption.

**Version**: 1.1.0 | **Ratified**: 2025-10-10 | **Last Amended**: 2025-10-13
