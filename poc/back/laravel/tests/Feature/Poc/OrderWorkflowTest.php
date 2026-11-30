<?php

use App\Models\AuditEvent;
use App\Poc\Workflow\Reactions\WriteAuditEvent;
use App\Poc\Workflow\RunContext;
use Illuminate\Support\Facades\Schema;

function order(array $overrides = []): array
{
    return array_merge(['order_id' => 'ORD-1', 'amount' => 50], $overrides);
}

describe('valid orders', function () {
    it('runs trigger then audit and writes one audit row', function () {
        $response = $this->postJson('/api/poc/orders', order());

        $response->assertCreated()
            ->assertJsonPath('status', 'completed')
            ->assertJsonPath('nodes.0.id', 'trigger')
            ->assertJsonPath('nodes.0.status', 'ok')
            ->assertJsonPath('nodes.1.id', 'audit')
            ->assertJsonPath('nodes.1.status', 'ok')
            ->assertJsonCount(2, 'nodes');

        $event = AuditEvent::sole();
        expect($event->order_id)->toBe('ORD-1')
            ->and($event->event)->toBe('order.received')
            ->and((float) $event->amount)->toBe(50.0)
            ->and($event->run_id)->toBe($response->json('run_id'));
    });

    it('accepts boundary amounts', function (float|int $amount) {
        $this->postJson('/api/poc/orders', order(['amount' => $amount]))->assertCreated();
    })->with([0.01, 49.99, 1_000_000]);

    it('defaults the currency to EUR', function () {
        $this->postJson('/api/poc/orders', order())->assertCreated();

        expect(AuditEvent::sole()->payload['currency'])->toBe('EUR');
    });
});

describe('amount validation', function () {
    it('rejects invalid amounts without writing anything', function (mixed $amount) {
        $this->postJson('/api/poc/orders', order(['amount' => $amount]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        expect(AuditEvent::count())->toBe(0);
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

    it('rejects an unknown or null currency', function (mixed $currency) {
        $this->postJson('/api/poc/orders', order(['currency' => $currency]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('currency');
    })->with(['unknown' => 'XXX', 'null' => null]);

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
        $this->postJson('/api/poc/orders', order(['id' => 99, 'is_admin' => true]))->assertCreated();

        expect(AuditEvent::sole()->id)->not->toBe(99);
    });
});

describe('body size limit', function () {
    it('rejects a body larger than 1 MiB with 413', function () {
        $this->postJson('/api/poc/orders', order(['customer' => str_repeat('a', 1_048_577)]))
            ->assertStatus(413)
            ->assertJsonPath('message', 'Request body too large.');

        expect(AuditEvent::count())->toBe(0);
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
            ->assertJsonPath('nodes.1.status', 'failed')
            ->assertJsonMissingPath('exception')
            ->assertJsonMissingPath('trace');

        expect($response->getContent())->not->toContain('secret database path');
    });
});
