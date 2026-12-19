import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Plan } from "@entities/plan/api";
import i18n from "@shared/i18n";
import { tick, until } from "@shared/testing/until";

import { LandingPage } from "./LandingPage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PLAN: Plan = {
  id: 1,
  name: "Basic",
  description: "For one device",
  badge: "POPULAR",
  type: "BOTH",
  traffic_limit_strategy: "NO_RESET",
  traffic_limit: 50,
  device_limit: 2,
  is_trial: false,
  order_index: 0,
  durations: [
    {
      days: 30,
      order_index: 0,
      prices: [{ currency: "RUB", price: "149.00", discounted_price: "119.20" }],
    },
  ],
  discount_percent: 20,
};

const appearance = {
  brand_name: "Test Shop",
  primary_color: null,
  shader_base: null,
  shader_tones: null,
  shader_enabled: false,
  snow_enabled: false,
  snow_drifts_enabled: false,
  has_logo: false,
  has_favicon: false,
};

let root: ReturnType<typeof createRoot>;
let container: HTMLElement;

beforeEach(async () => {
  await i18n.changeLanguage("en");
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("LandingPage", () => {
  it("shows the public catalog, prices and sign-in links to a guest", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/plans/public")) {
          return Response.json({ items: [PLAN], total: 1, anchor_currency: "RUB" });
        }
        if (String(url).includes("/appearance/cabinet")) return Response.json(appearance);
        return Response.json({});
      }),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });
    await until(() => expect(client.isFetching()).toBe(0));
    await tick();

    expect(container.textContent).toContain("Basic");
    expect(container.textContent).toContain("For one device");
    expect(container.textContent).toContain("119.20");
    expect(container.textContent).toContain("Choose plan");
    expect(container.textContent).toContain("Test Shop");

    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/login");
    expect(hrefs).toContain(`/login?next=${encodeURIComponent("/purchase/1")}`);
    expect(hrefs).toContain("/legal");
  });

  it("lets a guest switch the landing language and refetches the catalog for it", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/plans/public")) {
        return Response.json({ items: [PLAN], total: 1, anchor_currency: "RUB" });
      }
      if (String(url).includes("/appearance/cabinet")) return Response.json(appearance);
      return Response.json({});
    });
    vi.stubGlobal("fetch", fetchMock);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });
    await until(() => expect(client.isFetching()).toBe(0));

    const ru = [...container.querySelectorAll("button")].find((button) => button.textContent === "RU");
    expect(ru?.getAttribute("aria-pressed")).toBe("false");
    await act(async () => {
      ru?.click();
    });
    await until(() => expect(container.textContent).toContain("Ваш привычный интернет."));
    await until(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/plans/public?locale=ru"))).toBe(true),
    );
    expect(ru?.getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps the landing usable when the catalog fails to load", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (String(url).includes("/plans/public")) {
          return Response.json({ detail: "Failed", code: "INTERNAL" }, { status: 500 });
        }
        if (String(url).includes("/appearance/cabinet")) return Response.json(appearance);
        return Response.json({});
      }),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });
    await until(() => expect(client.isFetching()).toBe(0));
    await tick();

    expect(container.textContent).toContain("Your everyday internet.");
    expect(container.textContent).toContain("Protected.");
    expect(container.textContent).toContain("Failed to load");
    expect(container.querySelector('a[href="/login"]')).not.toBeNull();
    expect(container.querySelector("header")?.className).toContain("sticky");
    expect(container.querySelector("header")?.className).toContain("top-0");
    expect(document.documentElement.classList.contains("landing-snap")).toBe(true);
    expect(container.querySelectorAll(".landing-snap-point").length).toBeGreaterThan(0);
  });
});
