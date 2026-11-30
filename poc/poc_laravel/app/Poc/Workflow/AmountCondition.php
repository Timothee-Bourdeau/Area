<?php

namespace App\Poc\Workflow;

/** Condition node: amount >= threshold goes to "priority", anything else to "standard". */
class AmountCondition
{
    public const PRIORITY = 'priority';

    public const STANDARD = 'standard';

    public function __construct(private readonly float $threshold) {}

    public function evaluate(RunContext $context): string
    {
        $amount = $context->get('trigger.amount');

        return is_numeric($amount) && (float) $amount >= $this->threshold
            ? self::PRIORITY
            : self::STANDARD;
    }
}
