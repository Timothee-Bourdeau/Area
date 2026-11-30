import { INestApplication, LogLevel } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { bodyMiddlewares } from './common/body-limit';
import { createValidationPipe } from './common/validation';
import { PocConfig } from './config';

/** Shared by main.ts and the tests, so the tests exercise the real pipeline. */
export function configureApp(app: INestApplication, config: PocConfig): void {
  (app as NestExpressApplication).disable('x-powered-by');
  for (const middleware of bodyMiddlewares(config.maxBodyBytes)) app.use(middleware);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
}

export function logLevels(env: NodeJS.ProcessEnv = process.env): LogLevel[] {
  return env.NODE_ENV === 'production' ? ['error', 'warn'] : ['error', 'warn', 'log'];
}
