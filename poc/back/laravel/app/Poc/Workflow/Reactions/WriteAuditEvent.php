<?php

namespace App\Poc\Workflow\Reactions;

use App\Models\AuditEvent;
use App\Poc\Workflow\Reaction;
use App\Poc\Workflow\RunContext;

/** The reaction: writes one audit row. */
class WriteAuditEvent implements Reaction
{
    public function handle(RunContext $context): array
    {
        $event = AuditEvent::create([
            'run_id' => $context->runId,
            'order_id' => $context->get('trigger.order_id'),
            'event' => 'order.received',
            'amount' => $context->get('trigger.amount'),
            'payload' => [
                'currency' => $context->get('trigger.currency'),
                'customer' => $context->get('trigger.customer'),
            ],
        ]);

        return ['audit_event_id' => $event->id];
    }
}
