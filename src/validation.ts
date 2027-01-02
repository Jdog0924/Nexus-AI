export type ToolId = "web_research" | "file_analysis" | "calculator";
export type AgentDefinition = {
  schemaVersion: 1;
  id: string;
  name: string;
  objective: string;
  instructions: string;
  provider: "mock";
  model: "safe-simulator";
  tools: ToolId[];
  requireApproval: boolean;
  maxSteps: number;
  updatedAt: string;
};
export type RunRecord = {
  id: string;
  agentId: string;
  agentName: string;
  task: string;
  createdAt: string;
  status: "simulated";
  steps: string[];
  result: string;
};

const TOOL_IDS = new Set<ToolId>(["web_research", "file_analysis", "calculator"]);
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,100}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeText(value: unknown, maxLength: number, fallback = "", multiline = false): string {
  if (typeof value !== "string") return fallback;
  const text = multiline ? value.replace(/\r\n?/g, "\n") : value;
  const controls = multiline ? /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g
    : /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;
  return text.replace(controls, "").trim().slice(0, maxLength);
}

function safeDate(value: unknown): string {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    return new Date().toISOString();
  }
  return new Date(value).toISOString();
}

export function makeId(): string {
  const source = globalThis.crypto;
  if (typeof source?.randomUUID === "function") return source.randomUUID();
  if (typeof source?.getRandomValues === "function") {
    const bytes = source.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  throw new Error("Secure random ID generation is unavailable.");
}

export function normalizeAgent(value: unknown): AgentDefinition | null {
  if (!isRecord(value) || value.schemaVersion !== 1) return null;

  const rawId = safeText(value.id, 100);
  const id = ID_PATTERN.test(rawId) ? rawId : makeId();
  const rawSteps = Number(value.maxSteps);
  const maxSteps = Number.isFinite(rawSteps)
    ? Math.max(1, Math.min(12, Math.trunc(rawSteps)))
    : 5;
  const tools = Array.isArray(value.tools)
    ? [...new Set(value.tools.filter((tool): tool is ToolId =>
        typeof tool === "string" && TOOL_IDS.has(tool as ToolId),
      ))]
    : [];

  return {
    schemaVersion: 1,
    id,
    name: safeText(value.name, 64, "Untitled agent") || "Untitled agent",
    objective: safeText(value.objective, 500, "", true),
    instructions: safeText(value.instructions, 4000, "", true),
    provider: "mock",
    model: "safe-simulator",
    tools,
    requireApproval: typeof value.requireApproval === "boolean" ? value.requireApproval : true,
    maxSteps,
    updatedAt: safeDate(value.updatedAt),
  };
}

// Import intentionally creates a new draft rather than updating the stored identity.
export function importAgentDraft(value: unknown): AgentDefinition | null {
  const agent = normalizeAgent(value);
  if (!agent) return null;
  return { ...agent, id: makeId(), updatedAt: new Date().toISOString() };
}

export function normalizeRun(value: unknown): RunRecord | null {
  if (!isRecord(value) || value.status !== "simulated") return null;
  const id = safeText(value.id, 100);
  const agentId = safeText(value.agentId, 100);
  if (!ID_PATTERN.test(id) || !ID_PATTERN.test(agentId)) return null;
  if (!Array.isArray(value.steps)) return null;

  return {
    id,
    agentId,
    agentName: safeText(value.agentName, 64, "Unknown agent"),
    task: safeText(value.task, 500),
    createdAt: safeDate(value.createdAt),
    status: "simulated",
    steps: value.steps
      .filter((step): step is string => typeof step === "string")
      .slice(0, 12)
      .map((step) => safeText(step, 300)),
    result: safeText(value.result, 1500),
  };
}
