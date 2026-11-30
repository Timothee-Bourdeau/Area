<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

/** Fake notification: it only writes a log line, so the PoC never calls a third party. */
class SendOrderNotification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $runId,
        public readonly string $orderId,
        public readonly string $branch,
    ) {}

    public function handle(): void
    {
        Log::info('Order notification sent.', [
            'run_id' => $this->runId,
            'order_id' => $this->orderId,
            'branch' => $this->branch,
        ]);
    }
}
