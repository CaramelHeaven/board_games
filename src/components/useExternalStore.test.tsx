import { act, render } from "@testing-library/preact";
import { describe, expect, it, vi } from "vitest";
import { useExternalStore } from "@/components/useExternalStore";

function createStore(initial: string) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    subscribe: vi.fn((listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }),
    get: () => value,
    set(next: string) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    listeners,
  };
}

function Probe({
  store,
  onRender,
}: {
  store: ReturnType<typeof createStore>;
  onRender: (value: string) => void;
}) {
  const value = useExternalStore(store.subscribe, store.get, () => "server");
  onRender(value);
  return <span>{value}</span>;
}

describe("useExternalStore", () => {
  it("renders the server snapshot first, then the client one", () => {
    const store = createStore("client");
    const seen: string[] = [];
    const { container } = render(
      <Probe store={store} onRender={(value) => seen.push(value)} />,
    );

    expect(seen[0]).toBe("server");
    expect(container).toHaveTextContent("client");
  });

  it("reads the client value straight away once the page has hydrated", () => {
    const store = createStore("client");
    render(<Probe store={store} onRender={() => undefined} />);

    const seen: string[] = [];
    render(<Probe store={store} onRender={(value) => seen.push(value)} />);
    expect(seen[0]).toBe("client");
  });

  it("follows changes and stops listening when unmounted", async () => {
    const store = createStore("a");
    const { container, unmount } = render(
      <Probe store={store} onRender={() => undefined} />,
    );

    await act(() => {
      store.set("b");
    });
    expect(container).toHaveTextContent("b");
    expect(store.subscribe).toHaveBeenCalledTimes(1);

    unmount();
    expect(store.listeners.size).toBe(0);
  });
});
