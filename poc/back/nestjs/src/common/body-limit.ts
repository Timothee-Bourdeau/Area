import type { NextFunction, Request, Response } from 'express';
import { json } from 'express';

interface BodyParserError extends Error {
  type?: string;
}

/**
 * Body handling, mounted by hand because Nest's default parser is disabled:
 *  1. Content-Length above the limit is refused before reading anything.
 *  2. express.json({limit}) counts the bytes actually received, so a chunked
 *     body without Content-Length is cut off as soon as it crosses the limit.
 *  3. Parser errors become JSON: 413 (too large) or 400 (malformed JSON).
 */
export function bodyMiddlewares(maxBytes: number) {
  const tooLarge = (res: Response) => {
    // The client may still be sending: close the connection after the answer.
    res.setHeader('Connection', 'close');
    res.status(413).json({ message: 'Request body too large.' });
  };

  const checkContentLength = (req: Request, res: Response, next: NextFunction) => {
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > maxBytes) return tooLarge(res);
    next();
  };

  const parser = json({ limit: maxBytes });

  const parserErrors = (err: BodyParserError, _req: Request, res: Response, next: NextFunction) => {
    if (err.type === 'entity.too.large') return tooLarge(res);
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      return void res.status(400).json({ message: 'Malformed JSON body.' });
    }
    next(err);
  };

  // A body that is not a JSON object (missing, array) is validated as an empty one.
  const ensureObject = (req: Request, _res: Response, next: NextFunction) => {
    const body: unknown = req.body;
    if (typeof body !== 'object' || body === null || Array.isArray(body)) req.body = {};
    next();
  };

  return [checkContentLength, parser, parserErrors, ensureObject];
}
