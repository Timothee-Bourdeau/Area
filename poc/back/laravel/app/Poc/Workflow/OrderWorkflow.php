<?php

namespace App\Poc\Workflow;

use App\Poc\Workflow\Reactions\WriteAuditEvent;
use Illuminate\Support\Str;
use Throwable;

/**
 * Smallest possible workflow (one AREA):
 *
 *   trigger -> audit
 *
 * Failure semantics: the first node that throws stops the run. Nodes already
 * executed are not rolled back, later nodes do not run.
 */
class OrderWorkflow
{
    /** @var array<string, Reaction> */
    private readonly array $reactions;

    public function __construct(WriteAuditEvent $audit)
    {
        $this->reactions = ['audit' => $audit];
    }

    /**
     * @param  array<string, mixed>  $trigger
     * @return array{run_id: string, status: string, nodes: list<array{id: string, status: string}>}
     *
     * @throws WorkflowFailedException when a node crashes
     */
    public function run(array $trigger): array
    {
        $context = new RunContext((string) Str::uuid(), $trigger);
        $nodes = [['id' => 'trigger', 'status' => 'ok']];

        foreach ($this->reactions as $id => $reaction) {
            try {
                $context->publish($id, $reaction->handle($context));
                $nodes[] = ['id' => $id, 'status' => 'ok'];
            } catch (Throwable $e) {
                $nodes[] = ['id' => $id, 'status' => 'failed'];

                throw new WorkflowFailedException($context->runId, $id, $nodes, $e);
            }
        }

        return ['run_id' => $context->runId, 'status' => 'completed', 'nodes' => $nodes];
    }
}
