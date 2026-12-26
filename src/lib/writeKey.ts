// Keep an ambiguous submission retryable for the lifetime of the open form.
export function writeKey() {
  let previous = '';
  let key = '';
  return (input: unknown) => {
    const serialized = JSON.stringify(input);
    if (serialized !== previous) {
      previous = serialized;
      key = crypto.randomUUID();
    }
    return key;
  };
}
