import { RunContext } from './run-context';

export interface Reaction {
  /** Runs the reaction and returns the values it publishes to later nodes. */
  handle(context: RunContext): Record<string, unknown>;
}
