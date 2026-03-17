import "@testing-library/jest-dom/vitest";

Object.defineProperty(globalThis.URL, "createObjectURL", {
  value: () => "blob:preview",
  writable: true,
});

Object.defineProperty(globalThis.URL, "revokeObjectURL", {
  value: () => undefined,
  writable: true,
});

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(globalThis, "ResizeObserver", {
  value: ResizeObserverMock,
  writable: true,
});
