export type RequeueableTask = {
  id: string;
  originTaskId?: string;
  retryCount?: number;
};

export function requeueTaskAfterGap<TTask extends RequeueableTask>(
  queue: TTask[],
  task: TTask,
  currentIndex: number,
  gap: number,
  maxRequeues: number,
) {
  const retryCount = task.retryCount ?? 0;

  if (retryCount >= maxRequeues) {
    return queue;
  }

  const originTaskId = task.originTaskId ?? task.id;
  const retryTask = {
    ...task,
    id: `${originTaskId}:retry:${retryCount + 1}`,
    originTaskId,
    retryCount: retryCount + 1,
  };
  const insertIndex = Math.min(queue.length, currentIndex + 1 + gap);

  return [...queue.slice(0, insertIndex), retryTask, ...queue.slice(insertIndex)];
}
