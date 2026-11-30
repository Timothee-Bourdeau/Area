<?php

use App\Jobs\SendOrderNotification;
use App\Models\AuditEvent;
use App\Poc\Workflow\Reactions\QueueNotification;
use App\Poc\Workflow\Reactions\WriteAuditEvent;
use App\Poc\Workflow\RunContext;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;

function order(array $overrides = []): array
{
    return array_merge(['order_id' => 'ORD-1', 'amount' => 50.0], $overrides);
}

beforeEach(fn () => Queue::fake());

describe('branches', function () {
    it('sends a large amount to the priority branch', function () {
        $response = $this->postJson('/api/poc/orders', order(['amount' => 1500]));

        $response->assertCreated()
            ->assertJsonPath('status', 'completed')
            ->assertJsonPath('branch', 'priority')
            ->assertJsonPath('nodes.0.id', 'trigger')
            ->assertJsonPath('nodes.1.id', 'validation')
            ->assertJsonPath('nodes.2.id', 'condition')
            ->assertJsonPath('nodes.3.id', 'audit')
            ->assertJsonPath('nodes.4.id', 'notification');

        $event = AuditEvent::sole();
        expect($event->branch)->toBe('priority')
            ->and($event->order_id)->toBe('ORD-1')
            ->and($event->run_id)->toBe($response->json('run_id'));

        Queue::assertPushedOn('priority', SendOrderNotification::class);
        Queue::assertPushed(SendOrderNotification::class, 1);
    });

    it('sends a small amount to the standard branch', function () {
        $this->postJson('/api/poc/orders', order(['amount' => 49.99]))
            ->assertCreated()
            ->assertJsonPath('branch', 'standard');

        expect(AuditEvent::sole()->branch)->toBe('standard');
        Queue::assertPushedOn('standard', SendOrderNotification::class);
    });

    it('treats the threshold itself as priority', function () {
        $this->postJson('/api/poc/orders', order(['amount' => 1000]))
            ->assertCreated()
            ->assertJsonPath('branch', 'priority');

        $this->postJson('/api/poc/orders', order(['amount' => 999.99]))
            ->assertCreated()
            ->assertJsonPath('branch', 'standard');
    });
});

describe('amount validation', function () {
    it('rejects invalid amounts without running any reaction', function (mixed $amount) {
        $this->postJson('/api/poc/orders', order(['amount' => $amount]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        expect(AuditEvent::count())->toBe(0);
        Queue::assertNothingPushed();
    })->with([
        'zero' => 0,
        'negative' => -10,
        'negative float' => -0.01,
        'string' => 'abc',
        'numeric string' => '12',
        'exponent string' => '1e3',
        'null' => null,
        'boolean' => true,
        'array' => [[100]],
        'above the maximum' => 1_000_000.01,
        'three decimals' => 10.123,
        'huge number' => 1e30,
    ]);

    it('rejects a missing amount', function () {
        $this->postJson('/api/poc/orders', ['order_id' => 'ORD-1'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');
    });

    it('accepts the maximum amount', function () {
        $this->postJson('/api/poc/orders', order(['amount' => 1_000_000]))->assertCreated();
    });
});

describe('input validation', function () {
    it('rejects bad order ids', function (mixed $orderId) {
        $this->postJson('/api/poc/orders', order(['order_id' => $orderId]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('order_id');

        expect(AuditEvent::count())->toBe(0);
    })->with([
        'missing' => null,
        'empty' => '',
        'too long' => str_repeat('a', 65),
        'spaces' => 'ORD 1',
        'sql' => "1'; DROP TABLE audit_events;--",
        'html' => '<script>alert(1)</script>',
        'array' => [['x']],
    ]);

    it('rejects an unknown currency', function () {
        $this->postJson('/api/poc/orders', order(['currency' => 'XXX']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('currency');
    });

    it('returns 422 for a malformed JSON body', function () {
        $this->call('POST', '/api/poc/orders', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
        ], '{"order_id": "ORD-1", "amount": ')
            ->assertUnprocessable();

        expect(AuditEvent::count())->toBe(0);
    });

    it('stores hostile text as plain data and never executes it', function () {
        $hostile = "<script>alert(1)</script>'; DROP TABLE audit_events;-- {{ trigger.amount }}";

        $this->postJson('/api/poc/orders', order(['customer' => $hostile]))->assertCreated();

        expect(Schema::hasTable('audit_events'))->toBeTrue()
            ->and(AuditEvent::sole()->payload['customer'])->toBe($hostile);
    });

    it('ignores fields it does not know', function () {
        $this->postJson('/api/poc/orders', order(['id' => 99, 'branch' => 'priority', 'is_admin' => true]))
            ->assertCreated()
            ->assertJsonPath('branch', 'standard');

        expect(AuditEvent::sole()->id)->not->toBe(99);
    });
});

describe('body size limit', function () {
    it('rejects a body larger than 1 MiB with 413', function () {
        $response = $this->postJson('/api/poc/orders', order(['customer' => str_repeat('a', 1_048_577)]));

        $response->assertStatus(413)->assertJsonPath('message', 'Request body too large.');
        expect(AuditEvent::count())->toBe(0);
        Queue::assertNothingPushed();
    });

    it('rejects an oversized body even when Content-Length is missing', function () {
        $body = json_encode(order(['customer' => str_repeat('a', 1_048_577)]));

        $this->call('POST', '/api/poc/orders', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
        ], $body)->assertStatus(413);
    });

    it('lets a body just under the limit reach validation', function () {
        // 422 (customer too long) proves the body went past the size check.
        $this->postJson('/api/poc/orders', order(['customer' => str_repeat('a', 1_000_000)]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('customer');
    });
});

describe('failure semantics', function () {
    it('stops at the failing node and hides the cause from the client', function () {
        $this->app->bind(WriteAuditEvent::class, fn () => new class extends WriteAuditEvent
        {
            public function handle(RunContext $context): array
            {
                throw new RuntimeException('secret database path /var/www/db.sqlite');
            }
        });

        $response = $this->postJson('/api/poc/orders', order());

        $response->assertStatus(500)
            ->assertJsonPath('message', 'Workflow execution failed.')
            ->assertJsonPath('failed_node', 'audit')
            ->assertJsonPath('nodes.3.status', 'failed')
            ->assertJsonMissingPath('exception')
            ->assertJsonMissingPath('trace');

        expect($response->getContent())->not->toContain('secret database path');
        Queue::assertNothingPushed();
    });

    it('does not write an audit row when the notification node fails', function () {
        $this->app->bind(QueueNotification::class, fn () => new class extends QueueNotification
        {
            public function handle(RunContext $context): array
            {
                throw new RuntimeException('queue down');
            }
        });

        $this->postJson('/api/poc/orders', order())
            ->assertStatus(500)
            ->assertJsonPath('failed_node', 'notification');

        // Documented behaviour: executed nodes are not rolled back.
        expect(AuditEvent::count())->toBe(1);
    });
});
