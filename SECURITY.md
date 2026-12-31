# Security Policy

## Status and scope

Nexus AI is an early-stage agent-builder concept. The repository's main branch currently documents the product direction; an open development pull request introduces a simulated builder, not a live agent runtime. The supported development line is `main`.

## Report a vulnerability

Do not publish exploit details in a public issue. Use GitHub's private vulnerability reporting feature from the repository's **Security** tab when enabled. Otherwise contact the repository owner privately through GitHub before disclosure.

## Security requirements for implementation

- Treat user instructions, model output, retrieved documents, and tool results as untrusted data. Prompt injection must never override application policy.
- Tool schemas must be allowlisted and validated server-side. A model may propose an action, but it cannot grant itself permissions.
- Require explicit user approval for consequential external actions, with a clear summary of the exact action and target.
- Keep credentials server-side and outside prompts, traces, browser storage, and logs.
- Enforce per-user permissions, rate limits, timeouts, execution budgets, and auditable traces.
- Never execute generated code directly on the application host. Any future execution must use a strongly isolated sandbox with restricted network, filesystem, CPU, memory, and time.
- Make mock/simulated actions visibly distinct from real integrations.

Do not connect production credentials or enable external actions until the threat model, authorization model, and sandbox design have been independently reviewed. Only test systems and accounts you own or are explicitly authorized to assess.
