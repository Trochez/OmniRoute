import { randomUUID } from "node:crypto";
import {
  renameSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  linkSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";
import { advance, startRun, type Run, type Dispatch, type Plan } from "./session.ts";

export function journal(root: string) {
  const directory = (id: string) => {
    if (!/^[0-9a-f-]{36}$/.test(id)) throw Error("invalid_run");
    return join(root, id);
  };
  mkdirSync(root, { recursive: true, mode: 0o700 });
  function open(id: string) {
    const dir = directory(id);
    const last = readdirSync(dir)
      .filter((f) => /^\d{8}\.json$/.test(f))
      .sort()
      .at(-1);
    let version = last ? Number(last.slice(0, 8)) : 0;
    function save(run: Run) {
      const tmp = join(dir, randomUUID() + ".tmp");
      writeFileSync(tmp, JSON.stringify(run), { flag: "wx", mode: 0o600, flush: true });
      // An exclusive hard link publishes exactly one successor even across processes.
      try {
        linkSync(tmp, join(dir, String(version + 1).padStart(8, "0") + ".json"));
        version++;
        // Keep two full checkpoints. Older names must stay occupied to fence stale writers.
        if (version > 2) {
          const marker = join(dir, randomUUID() + ".tmp");
          try {
            writeFileSync(marker, "", { flag: "wx", mode: 0o600 });
            renameSync(marker, join(dir, String(version - 2).padStart(8, "0") + ".json"));
          } catch {
            // Compaction is optional. The successor is already committed.
          }
        }
      } finally {
        unlinkSync(tmp);
      }
    }
    function read(): Run {
      if (!last) throw Error("missing_checkpoint");
      const run = JSON.parse(readFileSync(join(dir, last), "utf8")) as Run;
      if (run.version !== 1) throw Error("unknown_version");
      return run;
    }
    return { read, save, version };
  }
  return {
    create(plan: Plan) {
      const run = startRun(plan),
        id = randomUUID();
      mkdirSync(directory(id), { mode: 0o700 });
      open(id).save(run);
      return id;
    },
    read(id: string) {
      const entry = open(id);
      return { id, version: entry.version, run: entry.read() };
    },
    list() {
      return readdirSync(root)
        .filter((f) => /^[0-9a-f-]{36}$/.test(f))
        .map((id) => {
          const r = open(id).read();
          return { id, startedAt: r.startedAt, state: r.state, profile: r.plan.profile };
        })
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    },
    async step(id: string, version: number, send: Dispatch, signal: AbortSignal) {
      const entry = open(id);
      if (entry.version !== version) throw Error("stale_checkpoint");
      const run = entry.read();
      await advance(run, entry.save, send, signal);
      return run;
    },
    pause(id: string, version: number) {
      const entry = open(id),
        run = entry.read();
      if (entry.version !== version || run.state !== "ready") throw Error("not_ready");
      run.state = "cancelled";
      entry.save(run);
    },
  };
}
