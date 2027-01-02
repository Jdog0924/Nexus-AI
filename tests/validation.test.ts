import assert from "node:assert/strict";
import test from "node:test";
import { importAgentDraft, makeId, normalizeAgent, normalizeRun } from "../src/validation.ts";

test("normalizes agent data from browser storage", () => {
  const agent = normalizeAgent({
    schemaVersion: 1,
    id: '"><img src=x onerror=alert(1)>',
    name: "  Research helper  ",
    objective: "  Summarize public information  ",
    instructions: "Be careful",
    tools: ["web_research", "not-a-tool", "calculator"],
    requireApproval: false,
    maxSteps: 999,
    updatedAt: "not-a-date",
  });

  assert.ok(agent);
  assert.match(agent.id, /^[a-f0-9-]{36}$/);
  assert.equal(agent.name, "Research helper");
  assert.deepEqual(agent.tools, ["web_research", "calculator"]);
  assert.equal(agent.maxSteps, 12);
  assert.equal(agent.requireApproval, false);
  assert.ok(Number.isFinite(Date.parse(agent.updatedAt)));
});

test("rejects invalid agent schemas and clamps unsafe step values", () => {
  assert.equal(normalizeAgent(null), null);
  assert.equal(normalizeAgent([]), null);
  assert.equal(normalizeAgent({ schemaVersion: 2 }), null);
  const agent = normalizeAgent({ schemaVersion: 1, id: "agent-1", maxSteps: "not-a-number" });
  assert.ok(agent);
  assert.equal(agent.maxSteps, 5);
  assert.equal(agent.requireApproval, true);
});

test("removes invisible direction and zero-width controls from imported text", () => {
  const agent = normalizeAgent({ schemaVersion: 1, id: "agent-safe", name: "Re\u202Esearch\u200B helper", objective: "Compare public sources" });
  assert.ok(agent);
  assert.equal(agent.name, "Research helper");
});

test("keeps imported agents on the mock provider and deduplicates tool permissions", () => {
  const agent = normalizeAgent({ schemaVersion: 1, id: "agent-import", name: "Imported", provider: "openai", model: "gpt-4.1", tools: ["calculator", "calculator", "host_shell", "web_research"] });
  assert.ok(agent);
  assert.equal(agent.provider, "mock");
  assert.equal(agent.model, "safe-simulator");
  assert.deepEqual(agent.tools, ["calculator", "web_research"]);
});

test("generates IDs with a UUID shape", () => {
  assert.match(makeId(), /^[a-f0-9-]{36}$/);
});

test("normalizes simulated run history and bounds its fields", () => {
  const run = normalizeRun({
    id: "run-1",
    agentId: "agent-1",
    agentName: "A".repeat(100),
    task: "T".repeat(800),
    createdAt: "2026-12-17T12:00:00.000Z",
    status: "simulated",
    steps: ["one", 3, "two", ...Array(20).fill("more")],
    result: "R".repeat(2000),
  });

  assert.ok(run);
  assert.equal(run.agentName.length, 64);
  assert.equal(run.task.length, 500);
  assert.equal(run.steps.length, 12);
  assert.equal(run.steps[0], "one");
  assert.equal(run.result.length, 1500);
});

test("rejects malformed run records", () => {
  assert.equal(normalizeRun(null), null);
  assert.equal(normalizeRun({ id: "run-1", status: "live" }), null);
  assert.equal(normalizeRun({
    id: "bad id",
    agentId: "agent-1",
    status: "simulated",
    steps: [],
  }), null);
});


test("importing the same exported agent creates independent drafts", () => {
  const saved = normalizeAgent({ schemaVersion: 1, id: "saved-agent", name: "Original", objective: "Research" });
  assert.ok(saved);
  const first = importAgentDraft(saved);
  const second = importAgentDraft(saved);
  assert.ok(first && second);
  assert.notEqual(first.id, saved.id);
  assert.notEqual(second.id, saved.id);
  assert.notEqual(first.id, second.id);
  assert.equal(first.objective, saved.objective);
  assert.equal(first.provider, "mock");
  assert.equal(importAgentDraft({ schemaVersion: 2 }), null);
});

test("preserves meaningful multiline instructions while removing unsafe invisible controls", () => {
  const agent = normalizeAgent({schemaVersion: 1, id: "saved-agent", name: "A\nB", objective: "First\r\nSecond", instructions: "Step 1\r\nStep 2\tOK\u202e"});
  assert.ok(agent);
  assert.equal(agent.name, "AB");
  assert.equal(agent.objective, "First\nSecond");
  assert.equal(agent.instructions, "Step 1\nStep 2\tOK");
});
