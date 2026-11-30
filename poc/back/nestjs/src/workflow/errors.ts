export interface NodeStatus {
  id: string;
  status: 'ok' | 'failed';
}

/** A node crashed. The cause is kept for the logs and never sent to the client. */
export class WorkflowFailedException extends Error {
  constructor(
    readonly runId: string,
    readonly failedNode: string,
    readonly nodes: NodeStatus[],
    override readonly cause: unknown,
  ) {
    super(`Workflow run ${runId} failed at node "${failedNode}".`);
  }
}
