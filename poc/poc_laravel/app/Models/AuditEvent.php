<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $run_id
 * @property string $order_id
 * @property string $event
 * @property string $branch
 * @property string $amount
 * @property array<string, mixed>|null $payload
 * @property Carbon|null $created_at
 */
#[Fillable(['run_id', 'order_id', 'event', 'branch', 'amount', 'payload'])]
class AuditEvent extends Model
{
    public $timestamps = false;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'payload' => 'array',
            'created_at' => 'datetime',
        ];
    }
}
