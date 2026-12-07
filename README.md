# Nexus AI

**Build, test, and orchestrate AI agents around real goals.**

Nexus AI is an agent-building workspace intended to turn a plain-language objective into a configurable, testable agent. Users should be able to define an agent's purpose, instructions, model provider, tools, and limits, then test it before allowing it to perform real work.

> Status: Early development. This repository currently establishes the product direction. Agent execution and provider integrations are not yet implemented.

## Product vision

- Create agents from a goal and refine their instructions in an editor.
- Configure model providers through user-supplied credentials, never hard-coded secrets.
- Define tools with explicit schemas, permissions, and approval requirements.
- Test agents in a simulated environment before enabling external actions.
- Save reusable agent configurations and version their changes.
- Coordinate specialist agents through explicit workflows, shared task state, and review checkpoints.
- Inspect execution traces, tool calls, costs, errors, and outputs.

## Trust and security

- Treat model output and retrieved content as untrusted input.
- Keep secrets out of source control, logs, and agent-visible context unless required.
- Require approval for consequential external actions.
- Apply tool allowlists, timeouts, rate limits, and execution budgets.
- Never execute arbitrary generated code directly on the host.
- Make agent actions observable and auditable.

## Planned architecture

- TypeScript web application for the builder and run history
- Backend orchestration service with provider adapters
- Persistent agent definitions and run records
- Tool registry with typed inputs, permissions, and policy checks
- Sandboxed execution boundary for any future code-running capability

Implementation choices will be validated as the first vertical slice is built.

## Roadmap

- [ ] Create the application shell and design system
- [ ] Define versioned agent and tool schemas
- [ ] Build an agent editor with local draft persistence
- [ ] Add a mock execution engine for safe end-to-end testing
- [ ] Add provider abstraction and secure configuration
- [ ] Implement approval-gated tool execution
- [ ] Add run traces, logs, and usage reporting
- [ ] Add multi-agent workflows with explicit handoffs

## Development

Nexus AI is experimental. Do not connect production credentials or rely on it for consequential autonomous actions until security controls and integrations are implemented and reviewed.

## License

License to be selected before public distribution.
