import { INestApplication, Logger } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from '../src/app.module';
import { loadConfig } from '../src/config';
import { DatabaseService } from '../src/database/database.service';
import { configureApp } from '../src/setup';

export interface TestApp {
  app: INestApplication;
  db: DatabaseService;
  close(): Promise<void>;
}

/**
 * A real Nest application (same pipeline as main.ts) on its own temporary
 * SQLite file. `customize` can replace providers, for example a failing reaction.
 */
export async function createTestApp(
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<TestApp> {
  Logger.overrideLogger(false);
  const dir = mkdtempSync(join(tmpdir(), 'poc-nestjs-'));
  process.env.DB_PATH = join(dir, 'test.sqlite');
  const builder = Test.createTestingModule({ imports: [AppModule] });
  const moduleRef = await customize(builder).compile();
  const app = moduleRef.createNestApplication({ bodyParser: false, logger: false });
  configureApp(app, loadConfig());
  await app.init();
  return {
    app,
    db: app.get(DatabaseService),
    async close() {
      await app.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export const count = (db: DatabaseService): number =>
  db.all<{ n: number }>('SELECT COUNT(*) AS n FROM audit_events')[0].n;
