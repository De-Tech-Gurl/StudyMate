export function getTaskStatus(task, today) {
  if (task.completedAt) return 'completed';
  if (task.dueDate && task.dueDate < today) return 'overdue';
  return 'pending';
}

export function sortTasksByDeadline(tasks = [], today) {
  return [...tasks].sort((a, b) => {
    const statusOrder = (task) => (getTaskStatus(task, today) === 'completed' ? 1 : 0);
    const statusDifference = statusOrder(a) - statusOrder(b);
    if (statusDifference !== 0) return statusDifference;

    const dueA = a.dueDate || '9999-12-31';
    const dueB = b.dueDate || '9999-12-31';
    return dueA.localeCompare(dueB) ||
      (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });
}
