import { Injectable } from '@nestjs/common';
import { NodeStatus, WorkflowFailedException } from './errors';
import { WriteAuditEvent } from './reactions/write-audit-event';
import { RunContext } from './run-context';

export interface RunResult {
  run_id: string;
  status: 'completed';
  nodes: NodeStatus[];
}

/**
 * Workflow of the PoC: trigger -> audit (one action, one reaction).
 * If the reaction throws, the run stops and the cause goes to the logs only.
 */
@Injectable()
export class OrderWorkflow {
  constructor(private readonly audit: WriteAuditEvent) {}

  /** @throws WorkflowFailedException when the reaction crashes */
  run(trigger: Record<string, unknown>): RunResult {
    const context = RunContext.start(trigger);
    const nodes: NodeStatus[] = [{ id: 'trigger', status: 'ok' }];
    try {
      context.publish('audit', this.audit.handle(context));
    } catch (error) {
      nodes.push({ id: 'audit', status: 'failed' });
      throw new WorkflowFailedException(context.runId, 'audit', nodes, error);
    }
    nodes.push({ id: 'audit', status: 'ok' });
    return { run_id: context.runId, status: 'completed', nodes };
  }
}
