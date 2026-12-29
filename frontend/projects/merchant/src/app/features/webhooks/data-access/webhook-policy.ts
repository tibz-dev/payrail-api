import { WebhookDelivery } from './webhooks.api';

// This is only a client-side eligibility hint. The server additionally checks merchant ownership and subscription activity.
export function canReplayDelivery(item: WebhookDelivery | null): boolean {
  return !!item && item.status === 'DEAD_LETTER' && Number.isInteger(item.replay_count) && item.replay_count >= 0 && item.replay_count < 3;
}
