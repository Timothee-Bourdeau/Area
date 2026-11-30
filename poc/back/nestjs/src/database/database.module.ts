import { Global, Module } from '@nestjs/common';
import { POC_CONFIG, loadConfig } from '../config';
import { DatabaseService } from './database.service';

@Global()
@Module({
  providers: [{ provide: POC_CONFIG, useFactory: () => loadConfig() }, DatabaseService],
  exports: [POC_CONFIG, DatabaseService],
})
export class DatabaseModule {}
