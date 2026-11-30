import { randomUUID } from 'node:crypto';

/**
 * Data shared between the nodes of one workflow run.
 *
 * Each node publishes values under its own id. Later nodes read them with a key
 * path such as "trigger.amount". A missing key is an error: the lookup never
 * falls back to a default value.
 */
export class RunContext {
  private readonly outputs = new Map<string, Record<string, unknown>>();

  constructor(
    readonly runId: string,
    trigger: Record<string, unknown>,
  ) {
    this.outputs.set('trigger', trigger);
  }

  static start(trigger: Record<string, unknown>): RunContext {
    return new RunContext(randomUUID(), trigger);
  }

  publish(nodeId: string, values: Record<string, unknown>): void {
    this.outputs.set(nodeId, values);
  }

  get(path: string): unknown {
    const dot = path.indexOf('.');
    const node = dot === -1 ? undefined : this.outputs.get(path.slice(0, dot));
    const key = path.slice(dot + 1);
    if (dot === -1 || node === undefined || !Object.hasOwn(node, key)) {
      throw new Error(`Unknown key path [${path}].`);
    }
    return node[key];
  }
}
