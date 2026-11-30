import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { WorkflowFailedException } from '../workflow/errors';

/**
 * Single place that turns exceptions into JSON responses.
 * Anything unexpected becomes a generic message: the cause only goes to the logs.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Workflow');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof WorkflowFailedException) {
      this.logger.error(
        `Run ${exception.runId} failed at node "${exception.failedNode}"`,
        exception.cause instanceof Error ? exception.cause.stack : String(exception.cause),
      );
      res.status(500).json({
        message: 'Workflow execution failed.',
        run_id: exception.runId,
        failed_node: exception.failedNode,
        nodes: exception.nodes,
      });
      return;
    }
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      res.status(exception.getStatus()).json(typeof body === 'string' ? { message: body } : body);
      return;
    }
    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );
    res.status(500).json({ message: 'Server error.' });
  }
}
