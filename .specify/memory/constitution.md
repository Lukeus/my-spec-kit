# My Spec Kit Constitution

## Core Principles

### I. Spec-Driven Separation
Every capability starts as a clear spec-kit wrapper module with strict boundaries between CLI, core
logic, configuration, and types so each layer stays independently testable and maintainable.

### II. User-Centered CLI Experience
CLI commands must be task-focused, offer complete help text, pair emojis with Chalk colors, and
support both scripted and interactive flows without sacrificing actionable messaging.

### III. Type Safety And Validation
All public APIs expose explicit TypeScript signatures, rely on strict mode, and validate external
inputs with Zod before use to keep runtime behavior predictable.

### IV. Context-Rich Error Handling
Errors surface through SpecKitWrapperError with descriptive codes and context payloads so callers can
recover gracefully and diagnose failures quickly.

### V. Testable And Documented Delivery
Public features require JSDoc, future-facing tests, and alignment with linting and formatting guards
to keep the toolkit understandable and regression-resistant.

## Operational Standards
- Use the prescribed dependency stack (commander, inquirer, chalk, fs-extra, yaml, zod) and prefer
	async/await for clarity and composability.
- Store user configuration in YAML under `~/.my-spec-kit/`, sanitize paths, and honor
	`SPEC_KIT_PATH` when invoking upstream tooling.
- Enforce security hygiene: never log sensitive data, validate template variables, and clean up
	temporary assets.
- Keep performance practical by caching configs when safe, streaming large I/O, and avoiding excess
	child processes.

## Development Workflow
- Maintain separation of concerns: CLI definitions live in `src/cli/cli.ts`, core wrapper logic in
	`src/lib/SpecKitWrapper.ts`, configuration handling in `src/config/ConfigManager.ts`, and shared
	contracts in `src/types/index.ts`.
- Apply the quality checklist before changes land: TypeScript build, ESLint, Prettier, error
	handling audits, and documentation expectations.
- Follow test-first intent by covering public behaviors and error scenarios, mocking external
	services while keeping integration coverage for end-to-end CLI flows.
- Prioritize developer UX in reviews by scrutinizing messaging, interactive defaults, and fallbacks
	when spec-kit is unavailable.

## Governance
This constitution guides all design and review discussions. Proposed amendments require consensus
from maintainers, supporting documentation in the repository, and a migration or communication plan
before adoption.

**Version**: 1.0.0 | **Ratified**: 2025-10-10 | **Last Amended**: 2025-10-10