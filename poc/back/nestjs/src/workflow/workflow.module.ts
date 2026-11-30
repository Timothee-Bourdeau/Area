import { Module } from '@nestjs/common';
import { OrderWorkflow } from './order-workflow';
import { WriteAuditEvent } from './reactions/write-audit-event';

@Module({
  providers: [OrderWorkflow, WriteAuditEvent],
  exports: [OrderWorkflow],
})
export class WorkflowModule {}
