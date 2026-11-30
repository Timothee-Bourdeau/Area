<?php

use App\Poc\Workflow\AmountCondition;
use App\Poc\Workflow\InvalidTriggerException;
use App\Poc\Workflow\Reactions\ValidateOrder;
use App\Poc\Workflow\RunContext;

it('reads published values by key path', function () {
    $context = new RunContext('run-1', ['amount' => 10.0]);
    $context->publish('condition', ['branch' => 'standard']);

    expect($context->get('trigger.amount'))->toBe(10.0)
        ->and($context->get('condition.branch'))->toBe('standard');
});

it('fails on a missing key instead of returning a default', function (string $path) {
    $context = new RunContext('run-1', ['amount' => 10.0]);

    $context->get($path);
})->with(['unknown key' => 'trigger.nope', 'unknown node' => 'audit.id', 'no dot' => 'trigger'])
    ->throws(InvalidArgumentException::class);

it('picks the branch from the threshold', function (float $amount, string $branch) {
    $condition = new AmountCondition(1000);

    expect($condition->evaluate(new RunContext('r', ['amount' => $amount])))->toBe($branch);
})->with([
    [0.01, 'standard'],
    [999.99, 'standard'],
    [1000.0, 'priority'],
    [5000.0, 'priority'],
]);

it('validation node rejects amounts the engine cannot trust', function (mixed $amount) {
    (new ValidateOrder(1_000_000))->handle(new RunContext('r', ['amount' => $amount]));
})->with([
    'string' => '10',
    'zero' => 0.0,
    'negative' => -1.0,
    'too large' => 1_000_001.0,
    'infinity' => INF,
    'nan' => NAN,
])->throws(InvalidTriggerException::class);

it('validation node accepts a normal amount', function () {
    $result = (new ValidateOrder(1_000_000))->handle(new RunContext('r', ['amount' => 25.5]));

    expect($result)->toBe(['valid' => true]);
});
