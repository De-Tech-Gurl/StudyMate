export function normalizeJsonPlaceholderTodos(payload, limit = 5) {
  if (!Array.isArray(payload)) {
    throw new TypeError('JSONPlaceholder returned an unexpected todo list.');
  }

  return payload.slice(0, limit).map((todo) => {
    if (
      !Number.isInteger(todo?.id) ||
      typeof todo.title !== 'string' ||
      !todo.title.trim() ||
      typeof todo.completed !== 'boolean'
    ) {
      throw new TypeError('JSONPlaceholder returned a todo with an invalid format.');
    }

    return {
      id: todo.id,
      title: todo.title.trim(),
      completed: todo.completed,
    };
  });
}
