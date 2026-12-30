import type { OrderSubmission } from './types';

export function readPendingOrder(_uid: string): OrderSubmission | null { return null; }
export function savePendingOrder(_uid: string, _order: OrderSubmission): void {
  throw new Error('Order submission requires the web preview until native storage is configured.');
}
export function clearPendingOrder(_uid: string): void {}
export function newSubmissionId(): string {
  throw new Error('Order submission requires the web preview until native storage is configured.');
}
