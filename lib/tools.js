// The four tools the agent can call, plus the two things the traces taught me:
// v1 attached the whole desk state to every tool result (wasted tokens),
// and nothing stopped the model from sending a weaker ACK code than the checks found.
import { Desk } from "./desk.js";

// How serious each ACK code is. A model must never pick a code below the one the checks found.
const SEVERITY = { AA: 0, CA: 0, AE: 1, CE: 1, AR: 2, CR: 2 };

export class AckGuardError extends Error {
  constructor(asked, fromChecks, hint = false) {
    super(
      `ACK guard: the model asked for ${asked} but the desk checks found ${fromChecks}` +
        (hint ? `. Call get_faults to see why, then call build_ack with code ${fromChecks}.` : ""),
    );
    this.name = "AckGuardError";
    this.asked = asked;
    this.fromChecks = fromChecks;
  }
}

/**
 * Build the tool table for one run.
 *
 * :param desk: A Desk with a message loaded.
 * :param opts: {bloat: whole desk state on every result (v1), guard: refuse weaker ACK codes (v3),
 *   hint: the refusal tells the model what to do next (v4)}.
 * :return: {defs: OpenAI tool definitions, call(name, rawArgs) -> JSON string}.
 */
export function makeTools(desk, { bloat = false, guard = false, hint = false } = {}) {
  const table = {
    get_state: { desc: "Show the desk state: workspace, samples, shield.", args: {}, run: () => desk.state() },
    get_faults: { desc: "List validation faults found in the message.", args: {}, run: () => desk.faults() },
    inspect_segment: {
      desc: "Inspect one segment, e.g. PID.",
      args: { segment: { type: "string" } },
      run: ({ segment }) => desk.forModel(desk.inspect(segment)),
    },
    build_ack: {
      desc: "Build the acknowledgment. code auto picks AA/AE/AR.",
      args: { code: { type: "string" } },
      run: ({ code }) => {
        const res = desk.buildAck({ code: code || "auto" });
        if (guard && res.ok && SEVERITY[res.code] < SEVERITY[res.codeFromChecks]) {
          desk.ack = null;
          throw new AckGuardError(res.code, res.codeFromChecks, hint);
        }
        return res;
      },
    },
  };

  const defs = Object.entries(table).map(([name, t]) => ({
    type: "function",
    function: {
      name,
      description: t.desc,
      parameters: { type: "object", properties: t.args, required: Object.keys(t.args) },
    },
  }));

  // Runs one tool. Throws on bad input or a guard refusal; the caller records it on the span.
  function call(name, rawArgs) {
    const tool = table[name];
    if (!tool) throw new Error(`unknown tool ${name}`);
    const args = rawArgs ? JSON.parse(rawArgs) : {};
    let res = tool.run(args);
    if (bloat && name !== "get_state") res = { ...res, _desk: desk.state() };
    return JSON.stringify(res);
  }

  return { defs, call, names: Object.keys(table) };
}

export function newDesk(sample, clock) {
  const desk = new Desk(clock);
  desk.loadSample(sample);
  return desk;
}
