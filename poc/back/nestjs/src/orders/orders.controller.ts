import { Body, Controller, Post } from '@nestjs/common';
import { OrderWorkflow, RunResult } from '../workflow/order-workflow';
import { StoreOrderDto } from './store-order.dto';

@Controller('api/poc/orders')
export class OrdersController {
  constructor(private readonly workflow: OrderWorkflow) {}

  // POST answers 201 by default in Nest.
  @Post()
  store(@Body() dto: StoreOrderDto): RunResult {
    return this.workflow.run({
      order_id: dto.order_id,
      amount: dto.amount,
      currency: dto.currency ?? 'EUR',
      customer: dto.customer ?? null,
    });
  }
}
