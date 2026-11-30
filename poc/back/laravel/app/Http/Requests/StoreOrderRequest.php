<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $maxAmount = (float) config('poc.max_amount');

        return [
            'order_id' => ['bail', 'required', 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/'],
            'amount' => [
                'bail',
                'required',
                // JSON numbers only: "12", true or "1e3" are rejected, not coerced.
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_int($value) && ! is_float($value)) {
                        $fail('The :attribute must be a JSON number.');
                    }
                },
                'numeric',
                'gt:0',
                'max:'.$maxAmount,
                'decimal:0,2',
            ],
            'currency' => ['sometimes', 'string', 'in:EUR,USD,GBP'],
            'customer' => ['sometimes', 'nullable', 'string', 'max:120'],
        ];
    }
}
