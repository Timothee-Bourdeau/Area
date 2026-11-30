<?php

namespace App\Poc\Workflow;

use RuntimeException;
use Throwable;

/** A node crashed. The run stops at that node and later nodes are not executed. */
class WorkflowFailedException extends RuntimeException
{
    /**
     * @param  list<array{id: string, status: string}>  $nodes
     */
    public function __construct(
        public readonly string $runId,
        public readonly string $failedNode,
        public readonly array $nodes,
        Throwable $previous,
    ) {
        parent::__construct("Workflow run [{$runId}] failed at node [{$failedNode}].", 0, $previous);
    }
}
