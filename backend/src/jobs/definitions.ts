export type JobType =
  | 'order_analyze'
  | 'cart_recovery_generate'
  | 'product_optimize'
  | 'review_intel'
  | 'inventory_forecast';

export type JobPayload = Record<string, any>;

