export type RetryPolicy = {
  maxAttemptsPerTask: number;
  maxRequeuesPerTask: number;
  requeueAfter: number;
};

export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttemptsPerTask: 2,
  maxRequeuesPerTask: 1,
  requeueAfter: 3,
};

export const NO_RETRY_POLICY: RetryPolicy = {
  maxAttemptsPerTask: 1,
  maxRequeuesPerTask: 0,
  requeueAfter: 0,
};
