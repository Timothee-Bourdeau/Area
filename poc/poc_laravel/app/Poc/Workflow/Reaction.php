<?php

namespace App\Poc\Workflow;

interface Reaction
{
    /**
     * Run the reaction and return the values it publishes to later nodes.
     *
     * @return array<string, mixed>
     */
    public function handle(RunContext $context): array;
}
