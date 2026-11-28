import { MIN_ORDER_USD, price as fmtPrice, stateOf, usd, type MarketData, type OrderIntent, type Strategy, type StrategyContext, type StrategyStatus } from "@hypr/core";

export interface GridConfig {
  coin: string;
  lower: number;
  upper: number;
  /** Number of grids (spaces between price lines). Lines = grids + 1. */
  grids: number;
  spacing: "arithmetic" | "geometric";
  /** USDC committed to the grid (margin on perps). */
  investment: number;
  /** Perps only. */
  leverage: number;
  /** Perps only. Spot grids are always "long" (they hold coins to sell above the price). */
  direction: "neutral" | "long" | "short";
  /** What to do when the price leaves the range. */
  outOfRange: "wait" | "stop";
}

interface Line {
  price: number;
  side: "buy" | "sell" | null;
  oid: number | null;
  /** True for orders placed after a fill (a completed buy-then-sell or sell-then-buy pays the grid profit). */
  counter: boolean;
}

interface GridState {
  lines: Line[];
  qty: number;
  lastFillCheck: number;
  roundTrips: number;
  gridProfit: number;
  initialized: boolean;
  lastPrice: number;
  outOfRangeLogged?: boolean;
}

export function gridPrices(c: Pick<GridConfig, "lower" | "upper" | "grids" | "spacing">): number[] {
  const out: number[] = [];
  for (let i = 0; i <= c.grids; i++) {
    out.push(c.spacing === "geometric" ? c.lower * (c.upper / c.lower) ** (i / c.grids) : c.lower + ((c.upper - c.lower) * i) / c.grids);
  }
  return out;
}

/** Coins per order: the whole (leveraged) investment spread evenly over the lines, valued at the middle of the range. */
export function orderQty(c: GridConfig, isSpot: boolean): number {
  const lev = isSpot ? 1 : Math.max(1, c.leverage);
  const mid = (c.lower + c.upper) / 2;
  return (c.investment * lev) / c.grids / mid;
}

export async function validateGrid(c: GridConfig, market: MarketData): Promise<string[]> {
  const p: string[] = [];
  const m = market.get(c.coin);
  if (!m) return ["Choose a market."];
  if (!(c.lower > 0) || !(c.upper > c.lower)) p.push("The upper price must be above the lower price.");
  if (!(c.grids >= 2 && c.grids <= 150)) p.push("Use between 2 and 150 grids.");
  if (!(c.investment > 0)) p.push("Enter how much USDC to put in the grid.");
  if (m.kind === "perp" && (c.leverage < 1 || c.leverage > (m.maxLeverage ?? 1))) p.push(`Leverage on ${m.label} must be between 1 and ${m.maxLeverage}.`);
  if (p.length) return p;
  const isSpot = m.kind === "spot";
  const qty = market.roundSize(c.coin, orderQty(c, isSpot));
  if (qty * c.lower < MIN_ORDER_USD) {
    const need = Math.ceil((MIN_ORDER_USD * c.grids * ((c.lower + c.upper) / 2)) / c.lower / (isSpot ? 1 : c.leverage));
    p.push(`Each order would be worth less than Hyperliquid's $${MIN_ORDER_USD} minimum. Use fewer grids, more leverage, or invest at least $${need}.`);
  }
  const px = await market.mid(c.coin).catch(() => 0);
  if (px && (px < c.lower || px > c.upper)) {
    p.push(`${m.label} is at ${fmtPrice(px)}, outside your range (${fmtPrice(c.lower)} to ${fmtPrice(c.upper)}). Set the range around the current price, for example ${fmtPrice(px * 0.92)} to ${fmtPrice(px * 1.08)}.`);
  }
  const step = gridPrices(c);
  const gap = (step[1]! - step[0]!) / step[0]!;
  if (gap < 0.0015) p.push(`The grids are only ${(gap * 100).toFixed(2)}% apart, less than the trading fees on a round trip. Use fewer grids or a wider range.`);
  return p;
}

export class GridStrategy implements Strategy<GridConfig> {
  private st(ctx: StrategyContext) {
    return stateOf<GridState>(ctx, () => ({ lines: [], qty: 0, lastFillCheck: ctx.now(), roundTrips: 0, gridProfit: 0, initialized: false, lastPrice: 0 }));
  }

  async start(ctx: StrategyContext, c: GridConfig): Promise<void> {
    const s = this.st(ctx);
    const m = ctx.market.require(c.coin);
    const isSpot = m.kind === "spot";
    const px = await ctx.market.mid(c.coin);
    s.lastPrice = px;
    s.qty = ctx.market.roundSize(c.coin, orderQty(c, isSpot));
    const direction = isSpot ? "long" : c.direction;
    if (!isSpot) await ctx.ex.setLeverage(c.coin, c.leverage, true);
    const prices = gridPrices(c);
    // Leave the line nearest the price empty, so no order fills the moment it is placed.
    let nearest = 0;
    prices.forEach((p, i) => {
      if (Math.abs(p - px) < Math.abs(prices[nearest]! - px)) nearest = i;
    });
    s.lines = prices.map((p, i) => ({ price: p, side: i === nearest ? null : p < px ? "buy" : "sell", oid: null, counter: false }));
    const sellsAbove = s.lines.filter((l) => l.side === "sell").length;
    const buysBelow = s.lines.filter((l) => l.side === "buy").length;
    // Long grids (and every spot grid) need the coins they will sell above the price; short grids need the short
    // they will buy back below it.
    const seed = direction === "long" ? sellsAbove : direction === "short" ? buysBelow : 0;
    if (seed > 0) {
      const [r] = await ctx.ex.placeOrders([{ coin: c.coin, side: direction === "long" ? "buy" : "sell", size: s.qty * seed, type: "market", slippage: 0.01, tag: "grid starting position" }]);
      if (r?.status === "rejected") throw new Error(`Could not open the starting position: ${r.error}`);
    }
    if (isSpot && direction === "long" && seed === 0) ctx.log("Price is at the top of the range: the grid starts with buy orders only.");
    s.initialized = true;
    ctx.log(`Grid ready: ${c.grids} grids from ${fmtPrice(c.lower)} to ${fmtPrice(c.upper)}, ${s.qty} ${m.base} per order`);
  }

  async tick(ctx: StrategyContext, c: GridConfig): Promise<void> {
    const s = this.st(ctx);
    if (!s.initialized) return;
    const px = await ctx.market.mid(c.coin);
    s.lastPrice = px;
    const label = ctx.market.require(c.coin).label;

    if (px < c.lower || px > c.upper) {
      if (c.outOfRange === "stop") return ctx.requestStop(`${label} moved to ${fmtPrice(px)}, outside the grid range`);
      if (!s.outOfRangeLogged) ctx.log(`${label} is at ${fmtPrice(px)}, outside the grid. Waiting for it to come back.`, "warn");
      s.outOfRangeLogged = true;
    } else s.outOfRangeLogged = false;

    // 1. Find orders that are no longer open: filled (place the counter order) or cancelled (place again).
    const open = new Set((await ctx.ex.openOrders()).map((o) => o.oid));
    const gone = s.lines.filter((l) => l.oid != null && !open.has(l.oid));
    if (gone.length) {
      const since = s.lastFillCheck - 60_000;
      const fills = await ctx.ex.fills(since);
      const filledOids = new Set(fills.map((f) => f.oid));
      s.lastFillCheck = ctx.now();
      for (const line of gone) {
        const i = s.lines.indexOf(line);
        if (!filledOids.has(line.oid!)) {
          // Not filled: cancelled outside the bot. Put it back.
          line.oid = null;
          continue;
        }
        const filledSide = line.side;
        if (line.counter) {
          s.roundTrips++;
          const neighbour = filledSide === "sell" ? s.lines[i - 1] : s.lines[i + 1];
          if (neighbour) s.gridProfit += s.qty * Math.abs(line.price - neighbour.price);
        }
        ctx.log(`${filledSide === "buy" ? "Bought" : "Sold"} ${s.qty} at ${fmtPrice(line.price)}`, "trade");
        line.side = null;
        line.oid = null;
        line.counter = false;
        const target = filledSide === "buy" ? s.lines[i + 1] : s.lines[i - 1];
        if (target && target.side === null) {
          target.side = filledSide === "buy" ? "sell" : "buy";
          target.counter = true;
          target.oid = null;
        }
      }
    }

    // 2. Place every line that should have an order but has none.
    const toPlace = s.lines.filter((l) => l.side && l.oid == null);
    if (!toPlace.length) return;
    const intents: OrderIntent[] = toPlace.map((l) => ({
      coin: c.coin,
      side: l.side!,
      size: s.qty,
      type: "limit",
      price: l.price,
      tif: "Gtc",
      tag: `grid ${l.side} ${fmtPrice(l.price)}`,
    }));
    const res = await ctx.ex.placeOrders(intents);
    res.forEach((r, k) => {
      const line = toPlace[k]!;
      if (r.status === "resting") line.oid = r.oid;
      else if (r.status === "filled") {
        // Filled at once (the price moved past it): treat as a fill on the next tick.
        line.oid = r.oid;
      }
    });
  }

  status(ctx: StrategyContext, c: GridConfig): StrategyStatus {
    const s = this.st(ctx);
    const m = ctx.market.get(c.coin);
    const label = m?.label ?? c.coin;
    const buys = s.lines.filter((l) => l.side === "buy").length;
    const sells = s.lines.filter((l) => l.side === "sell").length;
    const prices = gridPrices(c);
    const gapPct = prices.length > 1 ? ((prices[1]! - prices[0]!) / prices[0]!) * 100 : 0;
    const inRange = s.lastPrice >= c.lower && s.lastPrice <= c.upper;
    const near = [...s.lines]
      .map((l, i) => ({ ...l, i }))
      .sort((a, b) => Math.abs(a.price - s.lastPrice) - Math.abs(b.price - s.lastPrice))
      .slice(0, 12)
      .sort((a, b) => b.price - a.price);
    return {
      headline: s.initialized
        ? `${label} grid: ${c.grids} grids from ${fmtPrice(c.lower)} to ${fmtPrice(c.upper)}${inRange ? "" : " (price is outside the range)"}`
        : `Grid on ${label} will start when you press Start.`,
      metrics: [
        { label: "Price", value: s.lastPrice ? fmtPrice(s.lastPrice) : "-", tone: inRange ? "neutral" : "warn" },
        { label: "Grid profit", value: usd(s.gridProfit), tone: s.gridProfit > 0 ? "up" : "neutral", hint: "Before fees" },
        { label: "Completed round trips", value: String(s.roundTrips) },
        { label: "Per grid", value: `${gapPct.toFixed(2)}%`, hint: `${s.qty || "-"} ${m?.base ?? ""} per order` },
        { label: "Orders", value: `${buys} buy · ${sells} sell` },
      ],
      tables: [
        {
          title: "Grid lines near the price",
          columns: ["Price", "Order", "Status"],
          rows: near.map((l) => [fmtPrice(l.price), l.side ? (l.side === "buy" ? "Buy" : "Sell") : "-", l.side ? (l.oid ? "Open" : "Waiting") : "Empty"]),
          empty: "The grid lines show here after you start.",
        },
      ],
      notes: [
        "Each completed buy-then-sell (or sell-then-buy) earns one grid of profit. If the price leaves the range, the grid waits with a full position on one side.",
      ],
    };
  }
}
