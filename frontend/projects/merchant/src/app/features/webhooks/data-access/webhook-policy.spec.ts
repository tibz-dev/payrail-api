import { describe, expect, it } from 'vitest';
import { WebhookDelivery } from './webhooks.api';
import { canReplayDelivery } from './webhook-policy';

const item: WebhookDelivery = {
  id:'00000000-0000-0000-0000-000000000001',event_id:'fixture-event',event_type:'payment.test',
  status:'DEAD_LETTER',attempt_count:8,replay_count:0,next_attempt_at:null,created_at:'2026-01-01T00:00:00Z',
};
describe('canReplayDelivery',()=>{
  it('permits only dead-letter deliveries below the replay limit',()=>{
    expect(canReplayDelivery(null)).toBe(false);
    expect(canReplayDelivery(item)).toBe(true);
    expect(canReplayDelivery({...item,replay_count:2})).toBe(true);
    expect(canReplayDelivery({...item,replay_count:3})).toBe(false);
    expect(canReplayDelivery({...item,replay_count:-1})).toBe(false);
    expect(canReplayDelivery({...item,status:'DELIVERED'})).toBe(false);
    expect(canReplayDelivery({...item,status:'PENDING'})).toBe(false);
    expect(canReplayDelivery({...item,status:'IN_FLIGHT'})).toBe(false);
  });
});
