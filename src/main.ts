import "./styles.css";
import { importAgentDraft, makeId, normalizeAgent, normalizeRun, type AgentDefinition, type RunRecord, type ToolId } from "./validation";
type ToolDefinition = { id: ToolId; name: string; description: string; risk: "read-only" | "local-only" };

const TOOLS: ToolDefinition[] = [
  { id: "web_research", name: "Web research", description: "Reserved for a future source-backed research adapter.", risk: "read-only" },
  { id: "file_analysis", name: "File analysis", description: "Reserved for a future user-approved file analysis adapter.", risk: "local-only" },
  { id: "calculator", name: "Calculator", description: "A future deterministic calculation tool.", risk: "local-only" },
];
const AGENTS_KEY = "nexus.agents.v1";
const RUNS_KEY = "nexus.runs.v1";
const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Nexus application root was not found.");


const HTML_ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char);
const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw.length > 1_000_000) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
};
const storedAgents = readJson(AGENTS_KEY);
let agents: AgentDefinition[] = Array.isArray(storedAgents)
  ? storedAgents.slice(0, 100).map(normalizeAgent).filter((agent): agent is AgentDefinition => agent !== null)
  : [];
const storedRuns = readJson(RUNS_KEY);
let runs: RunRecord[] = Array.isArray(storedRuns)
  ? storedRuns.slice(0, 30).map(normalizeRun).filter((run): run is RunRecord => run !== null)
  : [];
const blankAgent = (): AgentDefinition => ({
  schemaVersion: 1, id: makeId(), name: "New agent", objective: "", instructions: "",
  provider: "mock", model: "safe-simulator", tools: [], requireApproval: true, maxSteps: 5,
  updatedAt: new Date().toISOString(),
});

let activeId = agents[0]?.id ?? "";
let current = agents[0] ? { ...agents[0] } : blankAgent();
let latestRun: RunRecord | null = runs[0] ?? null;
let notice = "Your drafts stay in this browser. No provider or external tool is connected.";

function persist(): boolean {
  try {
    localStorage.setItem(AGENTS_KEY, JSON.stringify(agents));
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs.slice(0, 30)));
    return true;
  } catch {
    notice = "Browser storage is unavailable. Export your agent JSON to keep a copy.";
    return false;
  }
}
async function importAgentFile(file: File | undefined): Promise<void> {
  if (!file) return;
  if (file.size > 64_000) {
    notice = "That file is too large. Agent JSON imports are limited to 64 KB.";
    render();
    return;
  }
  try {
    const parsed: unknown = JSON.parse(await file.text());
    const imported = importAgentDraft(parsed);
    if (!imported) {
      notice = "This file is not a supported Nexus agent definition (schema version 1).";
      render();
      return;
    }
    current = imported;
    activeId = "";
    latestRun = null;
    notice = "Agent JSON imported as a new, unsaved copy. Review its instructions and tool permissions, then save it when ready.";
  } catch {
    notice = "The selected file is not valid JSON. Your current agent draft was not changed.";
  }
  render();
}
function readForm(): AgentDefinition {
  const form = root!.querySelector<HTMLFormElement>("#agent-form")!;
  const data = new FormData(form);
  const tools = TOOLS.filter((tool) => data.getAll("tools").includes(tool.id)).map((tool) => tool.id);
  const rawId = String(data.get("id") || "");
  const id = /^[a-zA-Z0-9_-]{1,100}$/.test(rawId) ? rawId : makeId();
  return {
    schemaVersion: 1, id,
    name: String(data.get("name") || "Untitled agent").trim().slice(0, 64),
    objective: String(data.get("objective") || "").trim().slice(0, 500),
    instructions: String(data.get("instructions") || "").trim().slice(0, 4000),
    provider: "mock", model: "safe-simulator", tools,
    requireApproval: data.get("requireApproval") === "on",
    maxSteps: Math.max(1, Math.min(12, Number(data.get("maxSteps")) || 5)),
    updatedAt: new Date().toISOString(),
  };
}
function render() {
  const selected = agents.map((agent) => `<button class="agent-row ${agent.id === activeId ? "selected" : ""}" aria-pressed="${agent.id === activeId}" data-action="select" data-id="${escapeHtml(agent.id)}"><span class="agent-avatar">${escapeHtml(agent.name.slice(0, 1).toUpperCase() || "A")}</span><span><strong>${escapeHtml(agent.name)}</strong><small>${escapeHtml(agent.objective || "No objective yet")}</small></span></button>`).join("");
  const toolRows = TOOLS.map((tool) => `<label class="tool-option"><input type="checkbox" name="tools" value="${tool.id}" ${current.tools.includes(tool.id) ? "checked" : ""}><span><strong>${tool.name}</strong><small>${tool.description}</small></span><em>${tool.risk}</em></label>`).join("");
  const trace = latestRun ? latestRun.steps.map((step, index) => `<li><span class="step-number">${index + 1}</span><span>${escapeHtml(step)}</span><b>Complete</b></li>`).join("") : '<p class="empty">Run a task to see its trace here.</p>';
  root!.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <a class="brand" href="#" aria-label="Nexus home"><span class="brand-mark">N</span><span>NEXUS<small>AGENT WORKSPACE</small></span></a>
        <div class="side-label">WORKSPACE</div>
        <button class="nav-item active"><span class="nav-index">01</span><span>Agent builder</span></button>
        <button class="nav-item" disabled title="Coming in a future release"><span class="nav-index">02</span><span>Run history</span><small>Later</small></button>
        <div class="side-heading"><span>YOUR AGENTS</span><button data-action="new" class="icon-button" aria-label="Create agent">＋</button></div>
        <div class="agent-list">${selected || '<p class="empty">No saved agents yet.</p>'}</div>
        <div class="sidebar-bottom"><span class="status-dot"></span> Local workspace <small>v0.1 · Preview</small></div>
      </aside>
      <main class="main">
        <header class="topbar"><div><span class="eyebrow">BUILD / CONFIGURE / TEST</span><h1>Agent builder</h1></div><div class="top-actions"><span class="mode-pill">◉ SIMULATION MODE</span><button class="button secondary" data-action="import">Import JSON</button><input id="agent-import" type="file" accept=".json,application/json" hidden><button class="button secondary" data-action="export">Export JSON</button><button class="button primary" data-action="save">Save agent</button></div></header>
        <div class="notice" role="status" aria-live="polite"><span class="notice-label">NOTE</span><span>${escapeHtml(notice)}</span></div>
        <div class="workspace-grid">
          <section class="editor-card">
            <div class="section-heading"><div><span class="eyebrow">01 / CONFIGURATION</span><h2>Define your agent</h2></div><span class="version">SCHEMA V1</span></div>
            <form id="agent-form">
              <input type="hidden" name="id" value="${escapeHtml(current.id)}">
              <label class="field"><span>Agent name</span><input name="name" maxlength="64" value="${escapeHtml(current.name)}" placeholder="Research analyst"></label>
              <label class="field"><span>Primary objective</span><textarea name="objective" maxlength="500" rows="3" placeholder="What should this agent help accomplish?">${escapeHtml(current.objective)}</textarea><small>Describe the outcome, not just the steps.</small></label>
              <label class="field"><span>Instructions</span><textarea name="instructions" maxlength="4000" rows="6" placeholder="Define the agent's role, boundaries, and expected output.">${escapeHtml(current.instructions)}</textarea></label>
              <div class="section-heading compact"><div><span class="eyebrow">02 / MODEL</span><h2>Execution provider</h2></div><span class="tag">Adapter interface reserved</span></div>
              <div class="provider-card"><span class="provider-icon">AI</span><span><strong>Safe simulator</strong><small>No API key required · No network requests · No real model calls</small></span><span class="connected">LOCAL</span></div>
              <div class="section-heading compact"><div><span class="eyebrow">03 / TOOLS</span><h2>Available capabilities</h2></div></div>
              <div class="tool-list">${toolRows}</div>
              <div class="section-heading compact"><div><span class="eyebrow">04 / GUARDRAILS</span><h2>Execution limits</h2></div></div>
              <div class="guardrail-row"><label class="approval"><input type="checkbox" name="requireApproval" ${current.requireApproval ? "checked" : ""}><span><strong>Require approval before external actions</strong><small>Always enabled for real integrations in future releases.</small></span></label><label class="limit-field"><span>Step limit</span><input name="maxSteps" type="number" min="1" max="12" value="${escapeHtml(String(current.maxSteps))}"></label></div>
            </form>
          </section>
          <section class="right-column">
            <div class="run-card"><div class="section-heading"><div><span class="eyebrow">05 / TEST DRIVE</span><h2>Try your agent</h2></div><span class="tag amber">Mock run only</span></div><label class="field"><span>Test task</span><textarea id="task-input" rows="4" placeholder="Give your agent a task to simulate..."></textarea></label><button class="button primary run-button" data-action="run">Run simulation</button><p class="microcopy">This creates a local demonstration trace. It does not call an AI model, browse the web, read files, or execute tools.</p></div>
            <div class="trace-card"><div class="section-heading"><div><span class="eyebrow">LIVE TRACE</span><h2>Execution log</h2></div><span class="tag">${latestRun ? "SIMULATED" : "IDLE"}</span></div><ol class="trace-list">${trace}</ol>${latestRun ? `<div class="result-box"><span class="eyebrow">SIMULATED OUTPUT</span><p>${escapeHtml(latestRun.result)}</p><small>${new Date(latestRun.createdAt).toLocaleString()}</small></div>` : ""}</div>
            <div class="history-card"><div class="section-heading"><h2>Recent runs</h2><span class="tag">${runs.length}</span></div>${runs.slice(0,4).map((run) => `<button class="history-row" data-action="show-run" data-id="${escapeHtml(run.id)}"><span class="history-icon">R</span><span><strong>${escapeHtml(run.agentName)}</strong><small>${escapeHtml(run.task)}</small></span><em>MOCK</em></button>`).join("") || '<p class="empty">No runs yet.</p>'}</div>
          </section>
        </div>
        <footer><span class="footer-brand">NEXUS AI · EARLY ACCESS FOUNDATION</span><nav class="legal-links" aria-label="Legal"><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/cookie-policy.html">Storage</a></nav><span class="footer-status">LOCAL DATA ONLY</span></footer>
      </main>
    </div>`;
}
function simulate(agent: AgentDefinition, task: string): RunRecord {
  const steps = [
    "Validated the agent definition and schema version.",
    `Loaded ${agent.tools.length} declared tool permission(s).`,
    agent.requireApproval ? "Approval gate is enabled for consequential actions." : "No external action was requested in this simulation.",
    `Applied the configured maximum of ${agent.maxSteps} steps.`,
    "Generated a local mock result. No provider or tool was invoked.",
  ];
  const result = agent.objective
    ? `Simulation complete for "${task}". The agent is configured to: ${agent.objective} This preview validates configuration only; connect a reviewed provider adapter before expecting real model output.`
    : `Simulation complete for "${task}". Add a primary objective to give this agent a clear purpose. No model or external tool was called.`;
  return { id: makeId(), agentId: agent.id, agentName: agent.name, task, createdAt: new Date().toISOString(), status: "simulated", steps, result };
}
root.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "new") { current = blankAgent(); activeId = ""; latestRun = null; notice = "New unsaved draft. Save it to keep it in this browser."; render(); }
  if (action === "select") { const found = agents.find((agent) => agent.id === button.dataset.id); if (found) { current = { ...found }; activeId = found.id; notice = "Draft loaded from this browser's local storage."; render(); } }
  if (action === "save") {
    current = readForm();
    if (!current.name || !current.objective) { notice = "Add an agent name and primary objective before saving."; render(); return; }
    agents = [current, ...agents.filter((agent) => agent.id !== current.id)].slice(0, 100);
    activeId = current.id; if (persist()) notice = "Agent draft saved locally."; render();
  }
  if (action === "run") {
    current = readForm();
    const task = root!.querySelector<HTMLTextAreaElement>("#task-input")?.value.trim() ?? "";
    if (!task) { notice = "Enter a test task before running a simulation."; render(); return; }
    latestRun = simulate(current, task);
    runs = [latestRun, ...runs].slice(0, 30);
    if (persist()) notice = "Simulation finished locally. No AI provider or external tool was called."; render();
  }
  if (action === "import") { root!.querySelector<HTMLInputElement>("#agent-import")?.click(); }
  if (action === "export") {
    current = readForm();
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `nexus-agent-${current.id}.json`; document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (action === "show-run") { latestRun = runs.find((run) => run.id === button.dataset.id) ?? latestRun; render(); }
});
root.addEventListener("change", (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id !== "agent-import") return;
  const file = input.files?.[0];
  void importAgentFile(file);
  input.value = "";
});
render();