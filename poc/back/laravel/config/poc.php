<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Order workflow PoC
    |--------------------------------------------------------------------------
    |
    | max_amount:     upper bound accepted for an order amount.
    | max_body_bytes: maximum HTTP body size accepted by the API (1 MiB).
    |
    */

    'max_amount' => (float) env('POC_MAX_AMOUNT', 1_000_000),

    'max_body_bytes' => (int) env('POC_MAX_BODY_BYTES', 1_048_576),

];
