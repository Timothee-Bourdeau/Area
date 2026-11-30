<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Order workflow PoC
    |--------------------------------------------------------------------------
    |
    | priority_threshold: amounts greater than or equal to this value take the
    |                     "priority" branch, the others the "standard" one.
    | max_amount:         upper bound accepted for an order amount.
    | max_body_bytes:     maximum HTTP body size accepted by the API (1 MiB).
    |
    */

    'priority_threshold' => (float) env('POC_PRIORITY_THRESHOLD', 1000),

    'max_amount' => (float) env('POC_MAX_AMOUNT', 1_000_000),

    'max_body_bytes' => (int) env('POC_MAX_BODY_BYTES', 1_048_576),

];
