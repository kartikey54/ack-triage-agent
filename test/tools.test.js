// Run with: npm test (node's built-in test runner, no model or network needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeTools, newDesk, AckGuardError } from "../lib/tools.js";

const clock = () => new Date("2026-12-13T15:58:00Z");
const fresh = (opts) => makeTools(newDesk("bw-oru-faulty", clock), opts);

test("the synthetic message has the PID-7 date of birth fault", () => {
  const faults = JSON.parse(fresh().call("get_faults", "{}"));
  assert.ok(faults.some((f) => f.field.startsWith("PID-7")), JSON.stringify(faults));
});

test("build_ack with code auto returns AE for the faulty message", () => {
  const res = JSON.parse(fresh().call("build_ack", '{"code":"auto"}'));
  assert.equal(res.code, "AE");
  assert.equal(res.codeFromChecks, "AE");
});

test("without the guard the model can force AA (the v1 bug)", () => {
  const res = JSON.parse(fresh().call("build_ack", '{"code":"AA"}'));
  assert.equal(res.code, "AA");
  assert.equal(res.codeFromChecks, "AE");
});

test("the v3 guard refuses an AA that the checks contradict", () => {
  const t = fresh({ guard: true });
  assert.throws(() => t.call("build_ack", '{"code":"AA"}'), AckGuardError);
  assert.equal(JSON.parse(t.call("build_ack", '{"code":"AE"}')).code, "AE");
});

test("v1 bloat attaches the whole desk state to every tool result", () => {
  const slim = fresh().call("get_faults", "{}").length;
  const fat = fresh({ bloat: true }).call("get_faults", "{}").length;
  assert.ok(fat > slim * 3, `slim ${slim} fat ${fat}`);
});

test("unknown tools throw so the span is marked as an error", () => {
  assert.throws(() => fresh().call("delete_everything", "{}"), /unknown tool/);
});

test("the v4 guard refusal tells the model the next step", () => {
  const t = fresh({ guard: true, hint: true });
  assert.throws(() => t.call("build_ack", '{"code":"AA"}'), /call build_ack with code AE/);
});
