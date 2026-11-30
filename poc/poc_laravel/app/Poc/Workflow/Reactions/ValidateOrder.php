<?php

namespace App\Poc\Workflow\Reactions;

use App\Poc\Workflow\InvalidTriggerException;
use App\Poc\Workflow\Reaction;
use App\Poc\Workflow\RunContext;

/**
 * Reaction 1. Re-checks the trigger data inside the engine.
 *
 * The HTTP layer already validates the request, but a workflow can also be
 * started by a hook, so the engine does not trust its caller.
 */
class ValidateOrder implements Reaction
{
    public function __construct(private readonly float $maxAmount) {}

    public function handle(RunContext $context): array
    {
        $amount = $context->get('trigger.amount');

        if (! is_int($amount) && ! is_float($amount)) {
            throw new InvalidTriggerException('The amount must be a number.');
        }

        if (! is_finite($amount) || $amount <= 0 || $amount > $this->maxAmount) {
            throw new InvalidTriggerException('The amount is out of range.');
        }

        return ['valid' => true];
    }
}
