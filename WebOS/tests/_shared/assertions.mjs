export function assertion(condition, message, details = undefined) {
  if (!condition) {
    const error = new Error(message);
    error.name = 'AssertionError';
    if (details !== undefined) error.details = details;
    throw error;
  }
  return true;
}

export function result(id, status, summary, details = {}) {
                                                                            
  return { ...details, id, status, summary };
}

export function normalizeError(error) {
  return {
    name: String(error?.name || 'Error'),
    message: String(error?.message || error || 'Unknown error'),
    stack: typeof error?.stack === 'string' ? error.stack.split('\n').slice(0, 8).join('\n') : undefined,
    details: error?.details
  };
}
