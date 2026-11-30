<?php

use App\Http\Controllers\OrderWorkflowController;
use Illuminate\Support\Facades\Route;

// PoC: one fixed workflow, started by an HTTP call (stand-in for a hook).
Route::post('poc/orders', [OrderWorkflowController::class, 'store'])->name('poc.orders.store');
