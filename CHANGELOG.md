# Changelog

All notable changes to this project for the CLI Experience Hardening initiative are documented here.

## [Unreleased]

### Added
- Introduced `MY_SPEC_KIT_METRICS_PATH` telemetry capture in CLI project commands with success/failure status logging.
- Added guarded `project extend --no-git-check` override that warns when git validation is skipped.
- Created `scripts/perf-check.mjs` and wired `npm run perf:ci` to enforce the sub-5s CLI benchmark.
- Documented telemetry workflow, performance guard, and support review cadence (see `docs/user-guide.md`, `docs/README.md`, `SUPPORT.md`).

### Improved
- Harmonized CLI remediation messaging with fallback suggestions when errors lack explicit guidance.
- Ensured onboarding metrics capture even when initialization aborts early.

### Testing
- Expanded integration coverage for metrics logging and the git validation override.
- Added perf benchmark script to the npm scripts catalogue for CI consumption.
