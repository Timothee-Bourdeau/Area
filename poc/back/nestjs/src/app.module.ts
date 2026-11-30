import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health.controller';
import { OrdersController } from './orders/orders.controller';
import { WorkflowModule } from './workflow/workflow.module';

@Module({
  imports: [DatabaseModule, WorkflowModule],
  controllers: [HealthController, OrdersController],
})
export class AppModule {}
