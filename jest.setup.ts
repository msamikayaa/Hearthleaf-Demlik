// Global test setup.
// - Local native modules (steep-focus) resolve to null via requireOptionalNativeModule.
// - MMKV is a Nitro module; replace it with an in-memory store in tests.

jest.mock('react-native-mmkv', () => {
  const createMMKV = () => {
    const data = new Map<string, string | number | boolean>();
    return {
      set: (key: string, value: string | number | boolean) => data.set(key, value),
      getString: (key: string) => {
        const v = data.get(key);
        return typeof v === 'string' ? v : undefined;
      },
      remove: (key: string) => data.delete(key),
      clearAll: () => data.clear(),
      getAllKeys: () => [...data.keys()],
    };
  };
  return { createMMKV };
});
