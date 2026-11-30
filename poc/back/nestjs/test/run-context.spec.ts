import { RunContext } from '../src/workflow/run-context';

describe('RunContext', () => {
  it('reads a published value by key path', () => {
    const context = new RunContext('run-1', { amount: 10 });
    context.publish('audit', { audit_event_id: 7 });
    expect(context.get('trigger.amount')).toBe(10);
    expect(context.get('audit.audit_event_id')).toBe(7);
  });

  it.each([
    ['unknown key', 'trigger.nope'],
    ['unknown node', 'audit.id'],
    ['no dot', 'trigger'],
  ])('fails on a missing key instead of returning a default (%s)', (_name, path) => {
    const context = new RunContext('run-1', { amount: 10 });
    expect(() => context.get(path)).toThrow(`Unknown key path [${path}].`);
  });
});
