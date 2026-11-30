<?php

use App\Poc\Workflow\RunContext;

it('reads published values by key path', function () {
    $context = new RunContext('run-1', ['amount' => 10.0]);
    $context->publish('audit', ['audit_event_id' => 7]);

    expect($context->get('trigger.amount'))->toBe(10.0)
        ->and($context->get('audit.audit_event_id'))->toBe(7);
});

it('fails on a missing key instead of returning a default', function (string $path) {
    $context = new RunContext('run-1', ['amount' => 10.0]);

    $context->get($path);
})->with(['unknown key' => 'trigger.nope', 'unknown node' => 'audit.id', 'no dot' => 'trigger'])
    ->throws(InvalidArgumentException::class);
