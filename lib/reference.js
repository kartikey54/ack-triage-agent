// HL7 v2.5.1 reference look-ups: segments, fields, data types, tables and trigger events.
// Pure functions over the bundled dictionary. They read no patient data, so other agent
// sites may call them through the bridge (bridge/bridge-actions.js).

import D from "./vendor/dict.js";

/** Most values a table answer lists. */
const MAX_TABLE_VALUES = 60;

/**
 * Describe one field of a segment.
 *
 * :param segId: Segment id, such as "PID".
 * :param no: Field number, 1-based.
 * :return: The field description, or null when the dictionary has no such field.
 */
function fieldInfo(segId, no) {
  const seg = D.SEGMENTS[segId];
  const f = seg && seg.fields[no - 1];
  if (!f) {
    return null;
  }
  const [name, dt, opt, table] = f;
  const out = {
    field: `${segId}-${no}`,
    name,
    dataType: dt,
    dataTypeName: D.DT_NAMES[dt] || dt,
    optionality: { R: "required", O: "optional", C: "conditional", B: "backward compatible" }[opt] || opt,
  };
  if (D.DATATYPES[dt]) {
    out.components = D.DATATYPES[dt].map((c, i) => `${segId}-${no}.${i + 1} ${c}`);
  }
  if (table) {
    out.table = tableInfo(table);
  }
  return out;
}

/**
 * Describe an HL7 table.
 *
 * :param id: Table number, such as "0008".
 * :return: The table with its values, or null.
 */
function tableInfo(id) {
  const t = D.TABLES[id];
  if (!t) {
    return { id, name: D.TABLE_NAMES[id] || "unknown", note: "This table's values are not in the bundled dictionary." };
  }
  const entries = Object.entries(t);
  return {
    id,
    name: D.TABLE_NAMES[id] || "",
    userDefined: Boolean(D.LOOSE_TABLES[id]),
    values: Object.fromEntries(entries.slice(0, MAX_TABLE_VALUES)),
    more: Math.max(0, entries.length - MAX_TABLE_VALUES),
  };
}

/**
 * Look up HL7 v2.5.1 reference facts.
 *
 * :param query: "PID" (segment), "PID-8" or "PID-8.1" (field), "table 0008" or "0008"
 *   (table), "ADT^A01" or "ADT_A01" (trigger event), or a data type such as "XPN".
 * :return: {ok: true, kind, ...} or {ok: false, reason}.
 */
export function lookupReference(query) {
  const q = String(query || "").trim().toUpperCase().replace(/\s+/g, " ");
  let m = /^([A-Z][A-Z0-9]{2})[-. ](\d{1,3})(?:\.(\d{1,2}))?$/.exec(q);
  if (m) {
    const info = fieldInfo(m[1], Number(m[2]));
    if (!info) {
      return { ok: false, reason: `The bundled dictionary has no ${m[1]}-${m[2]}. It covers ${Object.keys(D.SEGMENTS).length} common segments.` };
    }
    return { ok: true, kind: "field", ...info };
  }
  m = /^(?:TABLE|HL7)?\s*(\d{4})$/.exec(q.replace(/^TABLE\s+/, "TABLE "));
  if (m) {
    return { ok: true, kind: "table", ...tableInfo(m[1]) };
  }
  m = /^([A-Z]{3})[\^_ ]([A-Z0-9]{3})$/.exec(q);
  if (m) {
    const ev = D.EVENTS[`${m[1]}^${m[2]}`];
    if (ev) {
      return { ok: true, kind: "event", key: `${m[1]}^${m[2]}`, ...ev };
    }
  }
  if (/^[A-Z][A-Z0-9]{2}$/.test(q) && D.SEGMENTS[q]) {
    const s = D.SEGMENTS[q];
    return {
      ok: true,
      kind: "segment",
      id: s.id,
      name: s.name,
      about: s.about,
      fields: s.fields.map((f, i) => `${s.id}-${i + 1} ${f[0]} (${f[1]}${f[2] === "R" ? ", required" : ""})`),
    };
  }
  if (D.DATATYPES[q] || D.DT_NAMES[q]) {
    return { ok: true, kind: "dataType", id: q, name: D.DT_NAMES[q] || q, components: D.DATATYPES[q] || [] };
  }
  return {
    ok: false,
    reason: "Use a segment (PID), a field (PID-8), a table (table 0008), a trigger event (ADT^A01) or a data type (XPN).",
  };
}
