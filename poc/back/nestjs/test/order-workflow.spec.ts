import { Logger } from '@nestjs/common';
import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { WriteAuditEvent } from '../src/workflow/reactions/write-audit-event';
import { count, createTestApp, TestApp } from './helpers';

const URL = '/api/poc/orders';
const order = (overrides: Record<string, unknown> = {}) => ({
  order_id: 'ORD-1',
  amount: 50.0,
  ...overrides,
});

interface Row {
  id: number;
  run_id: string;
  order_id: string;
  event: string;
  amount: number;
  payload: string;
}
const audits = (t: TestApp) => t.db.all<Row>('SELECT * FROM audit_events');

let t: TestApp;
const post = (body: unknown) => request(t.app.getHttpServer()).post(URL).send(body as object);

describe('POC order workflow (HTTP)', () => {
  beforeEach(async () => {
    t = await createTestApp();
  });
  afterEach(() => t.close());

  describe('health', () => {
    it('answers 200 on /up', async () => {
      await request(t.app.getHttpServer()).get('/up').expect(200);
    });
  });

  describe('valid orders', () => {
    it('runs trigger then audit and writes one audit row', async () => {
      const res = await post(order({ amount: 50 })).expect(201);
      expect(res.body).toEqual({
        run_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        status: 'completed',
        nodes: [
          { id: 'trigger', status: 'ok' },
          { id: 'audit', status: 'ok' },
        ],
      });
      expect(audits(t)).toHaveLength(1);
      expect(audits(t)[0]).toMatchObject({
        run_id: res.body.run_id,
        order_id: 'ORD-1',
        event: 'order.received',
        amount: 50,
      });
    });
  });

  describe('amount validation', () => {
    const invalid: [string, unknown][] = [
      ['zero', 0],
      ['negative', -10],
      ['negative float', -0.01],
      ['string', 'abc'],
      ['numeric string', '12'],
      ['exponent string', '1e3'],
      ['null', null],
      ['boolean', true],
      ['array', [100]],
      ['above the maximum', 1_000_000.01],
      ['three decimals', 10.123],
      ['huge number', 1e30],
      ['exponent notation below one cent (1e-7)', 1e-7],
      ['sub-cent', 0.001],
    ];
    it.each(invalid)('rejects %s', async (_name, amount) => {
      const res = await post(order({ amount })).expect(422);
      expect(res.body.errors.amount).toEqual(expect.any(Array));
      expect(res.body.errors.amount.length).toBeGreaterThan(0);
      expect(typeof res.body.message).toBe('string');
      expect(count(t.db)).toBe(0);
    });

    it('rejects a missing amount', async () => {
      const res = await post({ order_id: 'ORD-1' }).expect(422);
      expect(res.body.errors.amount).toBeDefined();
    });

    it.each([0.01, 19.99, 49.99, 1_000_000])('accepts %p', async (amount) => {
      await post(order({ amount })).expect(201);
    });
  });

  describe('input validation', () => {
    const badIds: [string, unknown][] = [
      ['missing', undefined],
      ['empty', ''],
      ['too long', 'a'.repeat(65)],
      ['spaces', 'ORD 1'],
      ['sql', "1'; DROP TABLE audit_events;--"],
      ['html', '<script>alert(1)</script>'],
      ['array', ['x']],
    ];
    it.each(badIds)('rejects order id: %s', async (_name, orderId) => {
      const res = await post(order({ order_id: orderId })).expect(422);
      expect(res.body.errors.order_id).toBeDefined();
      expect(count(t.db)).toBe(0);
    });

    it('rejects an unknown currency', async () => {
      const res = await post(order({ currency: 'XXX' })).expect(422);
      expect(res.body.errors.currency).toBeDefined();
    });

    it('rejects a null currency', async () => {
      const res = await post(order({ currency: null })).expect(422);
      expect(res.body.errors.currency).toBeDefined();
    });

    it('defaults an absent currency to EUR', async () => {
      await post(order()).expect(201);
      expect(JSON.parse(audits(t)[0].payload)).toEqual({ currency: 'EUR', customer: null });
    });

    it('returns 400 with a JSON message for a malformed JSON body', async () => {
      const res = await request(t.app.getHttpServer())
        .post(URL)
        .set('Content-Type', 'application/json')
        .send('{"order_id": "ORD-1", "amount": ')
        .expect(400);
      expect(typeof res.body.message).toBe('string');
      expect(count(t.db)).toBe(0);
    });

    it('stores hostile text as plain data and never executes it', async () => {
      const hostile = "<script>alert(1)</script>'; DROP TABLE audit_events;-- {{ trigger.amount }}";
      await post(order({ customer: hostile })).expect(201);
      expect(JSON.parse(audits(t)[0].payload).customer).toBe(hostile);
      expect(count(t.db)).toBe(1);
    });

    it('ignores fields it does not know', async () => {
      const res = await post(order({ id: 99, is_admin: true })).expect(201);
      expect(res.body.status).toBe('completed');
      expect(audits(t)[0].id).not.toBe(99);
    });
  });

  describe('body size limit', () => {
    it('rejects a body larger than 1 MiB with 413', async () => {
      const res = await post(order({ customer: 'a'.repeat(1_048_577) })).expect(413);
      expect(res.body.message).toBe('Request body too large.');
      expect(count(t.db)).toBe(0);
    });

    it('rejects an oversized body even when Content-Length is missing (chunked)', async () => {
      await t.app.listen(0, '127.0.0.1');
      const { port } = t.app.getHttpServer().address() as AddressInfo;
      const body = Buffer.from(JSON.stringify(order({ customer: 'a'.repeat(1_048_577) })));

      let chunked = false;
      const { status, text } = await new Promise<{
        status: number;
        text: string;
      }>((resolve, reject) => {
        let responded = false;
        const req = httpRequest(
          {
            host: '127.0.0.1',
            port,
            path: URL,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }, // no Content-Length: chunked
          },
          (res) => {
            let data = '';
            res.setEncoding('utf8');
            res.on('data', (chunk: string) => (data += chunk));
            res.on('end', () => {
              responded = true;
              resolve({ status: res.statusCode ?? 0, text: data });
            });
          },
        );
        // The server may close the socket while we are still sending.
        req.on('error', (err) => {
          if (!responded) reject(err);
        });
        for (let i = 0; i < body.length; i += 16_384) req.write(body.subarray(i, i + 16_384));
        req.end();
        chunked = req.chunkedEncoding;
      });

      expect(chunked).toBe(true); // Transfer-Encoding: chunked, no Content-Length
      expect(status).toBe(413);
      expect(JSON.parse(text).message).toBe('Request body too large.');
      expect(count(t.db)).toBe(0);
    });

    it('lets a body just under the limit reach validation', async () => {
      // 422 (customer too long) proves the body went past the size check.
      const res = await post(order({ customer: 'a'.repeat(1_000_000) })).expect(422);
      expect(res.body.errors.customer).toBeDefined();
    });
  });
});

describe('POC failure (HTTP)', () => {
  afterEach(() => t.close());

  it('hides the cause from the client', async () => {
    const errorLog = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    t = await createTestApp((b) =>
      b.overrideProvider(WriteAuditEvent).useValue({
        handle() {
          throw new Error('secret database path /var/www/db.sqlite');
        },
      }),
    );
    const res = await post(order()).expect(500);
    expect(res.body.message).toBe('Workflow execution failed.');
    expect(res.body.failed_node).toBe('audit');
    expect(res.body.nodes).toEqual([
      { id: 'trigger', status: 'ok' },
      { id: 'audit', status: 'failed' },
    ]);
    expect(res.body).not.toHaveProperty('exception');
    expect(res.body).not.toHaveProperty('trace');
    expect(res.text).not.toContain('secret database path');
    expect(res.text.toLowerCase()).not.toContain('trace');
    expect(res.text.toLowerCase()).not.toContain('exception');
    // The cause goes to the logs.
    expect(errorLog.mock.calls.flat().join(' ')).toContain('secret database path');
    errorLog.mockRestore();
  });
});
