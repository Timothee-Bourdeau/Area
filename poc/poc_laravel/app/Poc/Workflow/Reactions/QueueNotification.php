<?php

namespace App\Poc\Workflow\Reactions;

use App\Jobs\SendOrderNotification;
use App\Poc\Workflow\Reaction;
use App\Poc\Workflow\RunContext;

/** Reaction 3. Puts a notification on the queue named after the branch. */
class QueueNotification implements Reaction
{
    public function handle(RunContext $context): array
    {
        $branch = (string) $context->get('condition.branch');

        SendOrderNotification::dispatch(
            $context->runId,
            (string) $context->get('trigger.order_id'),
            $branch,
        )->onQueue($branch);

        return ['queue' => $branch];
    }
}
