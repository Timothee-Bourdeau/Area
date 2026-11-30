<?php

namespace App\Poc\Workflow;

use App\Poc\Workflow\Reactions\QueueNotification;
use App\Poc\Workflow\Reactions\ValidateOrder;
use App\Poc\Workflow\Reactions\WriteAuditEvent;
use Illuminate\Support\Str;
use Throwable;

/**
 * Fixed workflow of the PoC:
 *
 *   trigger -> validation -> condition(amount) -+-> priority: audit -> notification
 *                                               +-> standard: audit -> notification
 *
 * Failure semantics: the first node that throws stops the run. Nodes already
 * executed are not rolled back, later nodes do not run.
 */
class OrderWorkflow
{
    public function __construct(
        private readonly ValidateOrder $validation,
        private readonly AmountCondition $condition,
        private readonly WriteAuditEvent $audit,
        private readonly QueueNotification $notification,
    ) {}

    /**
     * @param  array<string, mixed>  $trigger
     * @return array{run_id: string, status: string, branch: string, nodes: list<array{id: string, status: string}>}
     *
     * @throws InvalidTriggerException when the trigger data breaks a business rule
     * @throws WorkflowFailedException when a node crashes
     */
    public function run(array $trigger): array
    {
        $context = new RunContext((string) Str::uuid(), $trigger);
        $nodes = [['id' => 'trigger', 'status' => 'ok']];

        $this->execute('validation', fn () => $this->validation->handle($context), $context, $nodes);

        $this->execute('condition', fn () => ['branch' => $this->condition->evaluate($context)], $context, $nodes);

        $this->execute('audit', fn () => $this->audit->handle($context), $context, $nodes);

        $this->execute('notification', fn () => $this->notification->handle($context), $context, $nodes);

        return [
            'run_id' => $context->runId,
            'status' => 'completed',
            'branch' => (string) $context->get('condition.branch'),
            'nodes' => $nodes,
        ];
    }

    /**
     * @param  callable(): array<string, mixed>  $node
     * @param  list<array{id: string, status: string}>  $nodes
     */
    private function execute(string $id, callable $node, RunContext $context, array &$nodes): void
    {
        try {
            $context->publish($id, $node());
            $nodes[] = ['id' => $id, 'status' => 'ok'];
        } catch (InvalidTriggerException $e) {
            throw $e;
        } catch (Throwable $e) {
            $nodes[] = ['id' => $id, 'status' => 'failed'];

            throw new WorkflowFailedException($context->runId, $id, $nodes, $e);
        }
    }
}
