# Nexus AI

**Build, configure, and safely test AI agents around real goals.**

Nexus AI is an early-stage agent workspace. The first application slice now includes a typed agent definition, a local agent editor, browser-local draft storage, JSON export, and an observable mock execution trace.

> **Current status:** The builder and simulation workflow are implemented. Live model-provider integrations, real tool execution, backend persistence, and multi-agent orchestration are not implemented.

## Run locally

- Install dependencies with `npm install`.
- Start the development server with `npm run dev`.
- Create a production build with `npm run build`.

## Current functionality

- Configure an agent name, objective, and instructions.
- Select planned tool capabilities from a typed allowlist.
- Set a step limit and approval preference.
- Save and reload agent drafts in the current browser.
- Export an agent definition as JSON.
- Run a local mock simulation and inspect its trace and output.
- Review recent simulated runs stored in browser local storage.

The simulator deliberately does **not** call an AI model, access the web, read local files, or execute tools. Tool selections are configuration metadata only. Agent drafts and simulated run history stay in this browser's local storage.

Privacy, terms, and storage notices are linked from the workspace footer. They describe the current prototype only and are not legal review.

## Deploy to Vercel

The repository includes a `vercel.json` configuration for its Vite production build:

- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

Connect this GitHub repository to Vercel and use the `feat/nexus-agent-builder-foundation` branch for a preview deployment. Use `main` for production after the reviewed pull request is merged. No environment variables are required for the current local-only simulator. Do not add provider secrets until a real provider integration has been implemented.

## Roadmap

- [x] Create the application shell and design system
- [x] Define a versioned agent configuration shape
- [x] Build an agent editor with local draft persistence
- [x] Add a safe mock execution flow and visible run trace
- [x] Add schema validation and automated tests
- [ ] Add provider adapters with user-managed secrets
- [ ] Implement approval-gated tool execution
- [ ] Add backend persistence and run history
- [ ] Add multi-agent workflows with explicit handoffs

## Trust and security

- Model output and retrieved content must be treated as untrusted.
- Secrets must never be committed or written to logs.
- Real consequential actions require explicit approval.
- Future tools must use allowlists, typed input validation, timeouts, rate limits, and execution budgets.
- Arbitrary generated code must never execute directly on the host.
- Do not connect production credentials or rely on Nexus for consequential autonomous actions until the security controls and integrations are implemented and reviewed.

## License

License to be selected before public distribution.
