import { describe, expect, it } from "vitest";
import { BotEngine, PaperExchange } from "@hypr/core";
import { fakeMarket } from "../../../packages/core/test/fixtures.ts";
import { gridApp } from "../src/app.ts";
import { gridPrices, validateGrid, type GridConfig } from "../src/strategy.ts";

const base: GridConfig = { coin: "BTC", lower: 90_000, upper: 110_000, grids: 10, spacing: "arithmetic", investment: 1000, leverage: 2, direction: "neutral", outOfRange: "wait" };

describe("grid maths", () => {
  it("spaces lines evenly in $ or %", () => {
    expect(gridPrices(base)).toEqual([90_000, 92_000, 94_000, 96_000, 98_000, 100_000, 102_000, 104_000, 106_000, 108_000, 110_000]);
    const g = gridPrices({ ...base, spacing: "geometric", lower: 100, upper: 400, grids: 2 });
    expect(g.map((x) => Math.round(x))).toEqual([100, 200, 400]);
  });
  it("refuses orders under the $10 minimum and grids tighter than fees", async () => {
    const { market } = await fakeMarket();
    expect(await validateGrid(base, market)).toEqual([]);
    expect((await validateGrid({ ...base, investment: 30, leverage: 1 }, market)).join()).toMatch(/minimum/);
    expect((await validateGrid({ ...base, grids: 150, lower: 99_000, upper: 101_000, investment: 100_000 }, market)).join()).toMatch(/apart/);
    expect((await validateGrid({ ...base, lower: 120_000, upper: 140_000 }, market)).join()).toMatch(/outside your range/);
  });
});

describe("grid on practice money", () => {
  it("places buys below and sells above, then sells one step up after a buy fills", async () => {
    const { info, market } = await fakeMarket();
    const paper = new PaperExchange(market, 10_000);
    const engine = new BotEngine({ app: gridApp, exchange: paper, market });
    await engine.start(base, { maxLossUsd: 0, maxOrderUsd: 0, maxPositionUsd: 0, closeOnStop: false });
    await engine.tick();
    let orders = await paper.openOrders();
    // 11 lines, the one at 100,000 left empty: 5 buys below, 5 sells above.
    expect(orders.filter((o) => o.side === "buy")).toHaveLength(5);
    expect(orders.filter((o) => o.side === "sell")).toHaveLength(5);
    expect(orders.every((o) => o.size === 0.002)).toBe(true);

    info.mids.BTC = 97_900; // fills the 98,000 buy
    await engine.tick();
    orders = await paper.openOrders();
    expect(orders.find((o) => o.side === "sell" && o.price === 100_000)).toBeTruthy();
    expect(orders.filter((o) => o.side === "buy")).toHaveLength(4);

    info.mids.BTC = 100_100; // fills the counter sell at 100,000: one round trip
    await engine.tick();
    const st = engine.status();
    expect(st.strategy.metrics?.find((m) => m.label === "Completed round trips")?.value).toBe("1");
    expect(st.strategy.metrics?.find((m) => m.label === "Grid profit")?.value).toBe("$4.00");
    expect(st.builderFees).toBeGreaterThan(0);

    await engine.stop("Stopped by you");
    expect(await paper.openOrders()).toHaveLength(0);
  });

  it("buys the coins a spot grid sells above the price", async () => {
    const { market } = await fakeMarket();
    const paper = new PaperExchange(market, 10_000);
    const engine = new BotEngine({ app: gridApp, exchange: paper, market });
    await engine.start({ ...base, coin: "@107", lower: 30, upper: 50, grids: 10, investment: 2000 }, { maxLossUsd: 0, maxOrderUsd: 0, maxPositionUsd: 0, closeOnStop: false });
    const acct = await paper.account();
    expect(acct.spot.find((b) => b.token === "HYPE")!.total).toBeCloseTo(5 * 5, 6); // 5 sell lines × 5 HYPE
  });

  it("stops when the price leaves the range if asked to", async () => {
    const { info, market } = await fakeMarket();
    const paper = new PaperExchange(market, 10_000);
    const engine = new BotEngine({ app: gridApp, exchange: paper, market });
    await engine.start({ ...base, outOfRange: "stop" }, { maxLossUsd: 0, maxOrderUsd: 0, maxPositionUsd: 0, closeOnStop: false });
    await engine.tick();
    info.mids.BTC = 120_000;
    await engine.tick();
    expect(engine.running).toBe(false);
    expect(engine.status().stopReason).toMatch(/outside the grid/);
  });
});
