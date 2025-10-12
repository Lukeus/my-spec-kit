# Support Playbook: CLI Experience Hardening

## Goal
Track post-release health for the CLI Experience Hardening initiative and ensure Success Criterion SC-004 (60% reduction in configuration/template support tickets) is achieved.

## Review Cadence
- **T+1 week:** Validate telemetry ingestion, confirm onboarding metrics (from `MY_SPEC_KIT_METRICS_PATH`) are flowing, and sample at least five project-new runs.
- **T+2 weeks:** Compare support ticket counts against the previous release baseline. Highlight categories still exceeding targets.
- **T+4 weeks:** Publish a retro summary including win/loss analysis and recommended follow-up actions.

## Metrics Dashboard
- **Telemetry Source:** Line-delimited JSON emitted to the path defined by `MY_SPEC_KIT_METRICS_PATH`.
- **Support Data:** Help desk export filtered for tags `config-error`, `template-missing`, `cli-init`.
- **Benchmarks:**
  - Project onboarding median duration ≤ 120 seconds.
  - Extend flow median duration ≤ 90 seconds.
  - < 5% of onboarding attempts log `status: "failure"` without a remediation follow-up ticket.

## Review Checklist
1. Pull telemetry slices for `project-new` and `project-extend` events (success vs failure counts).
2. Correlate failures with support tickets; ensure remediation guidance matched the reported issue.
3. Re-run `npm run perf:ci` to confirm performance thresholds remain intact on the latest build.
4. Audit the top five support tickets for remediation coverage—flag any missing actionable guidance for follow-up.
5. Update the changelog and documentation with any discovered gaps and create issues for future hardening work.

## Escalation Paths
- **Product:** Raise blocking regressions with the CLI PM via Slack `#spec-kit-release`.
- **Engineering:** Open a high-priority GitHub issue and assign the on-call maintainer.
- **Documentation:** File updates in the `docs/` directory referencing this playbook for traceability.
