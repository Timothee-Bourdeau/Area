<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreOrderRequest;
use App\Poc\Workflow\InvalidTriggerException;
use App\Poc\Workflow\OrderWorkflow;
use App\Poc\Workflow\WorkflowFailedException;
use Illuminate\Http\JsonResponse;

class OrderWorkflowController extends Controller
{
    public function store(StoreOrderRequest $request, OrderWorkflow $workflow): JsonResponse
    {
        $data = $request->validated();

        $trigger = [
            'order_id' => $data['order_id'],
            'amount' => (float) $data['amount'],
            'currency' => $data['currency'] ?? 'EUR',
            'customer' => $data['customer'] ?? null,
        ];

        try {
            return response()->json($workflow->run($trigger), 201);
        } catch (InvalidTriggerException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (WorkflowFailedException $e) {
            // The cause goes to the logs, never to the client.
            report($e);

            return response()->json([
                'message' => 'Workflow execution failed.',
                'run_id' => $e->runId,
                'failed_node' => $e->failedNode,
                'nodes' => $e->nodes,
            ], 500);
        }
    }
}
