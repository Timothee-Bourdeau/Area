<?php

namespace App\Poc\Workflow;

use InvalidArgumentException;

/**
 * Data shared between the nodes of one workflow run.
 *
 * Each node publishes a set of values under its own id. Later nodes read them
 * with a key path such as "trigger.amount". A missing key is an error: the
 * lookup never falls back to a default value.
 */
final class RunContext
{
    /** @var array<string, array<string, mixed>> */
    private array $outputs = [];

    /**
     * @param  array<string, mixed>  $trigger
     */
    public function __construct(public readonly string $runId, array $trigger)
    {
        $this->outputs['trigger'] = $trigger;
    }

    /**
     * @param  array<string, mixed>  $values
     */
    public function publish(string $nodeId, array $values): void
    {
        $this->outputs[$nodeId] = $values;
    }

    public function get(string $path): mixed
    {
        $parts = explode('.', $path, 2);

        if (count($parts) !== 2 || ! array_key_exists($parts[0], $this->outputs)
            || ! array_key_exists($parts[1], $this->outputs[$parts[0]])) {
            throw new InvalidArgumentException("Unknown key path [{$path}].");
        }

        return $this->outputs[$parts[0]][$parts[1]];
    }
}
