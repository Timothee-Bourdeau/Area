import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Reaction } from '../reaction';
import { RunContext } from '../run-context';

/** The reaction: writes one audit row. */
@Injectable()
export class WriteAuditEvent implements Reaction {
  constructor(private readonly database: DatabaseService) {}

  handle(context: RunContext): Record<string, unknown> {
    const id = this.database.addAuditEvent({
      runId: context.runId,
      orderId: context.get('trigger.order_id') as string,
      event: 'order.received',
      amount: context.get('trigger.amount') as number,
      payload: JSON.stringify({
        currency: context.get('trigger.currency'),
        customer: context.get('trigger.customer'),
      }),
    });
    return { audit_event_id: id };
  }
}
