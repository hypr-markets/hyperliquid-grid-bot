import type { AppDefinition } from "@hypr/core";
import { GridStrategy, validateGrid, type GridConfig } from "./strategy.ts";

export const gridApp: AppDefinition<GridConfig> = {
  id: "grid-bot",
  name: "Hypr Grid Bot",
  agentName: "Hypr Grid",
  tagline: "Buy low and sell high automatically inside a price range, on any Hyperliquid perp or spot market.",
  description:
    "A grid bot places a ladder of buy orders below the price and sell orders above it. Each time the price moves down one step it buys, and each time it moves back up it sells, keeping the difference. It earns most in markets that move sideways, and it holds a full position on one side if the price leaves the range.",
  howItWorks: [
    "Pick a range: the lowest and highest price you expect the market to trade in.",
    "Choose the grids: more grids means more, smaller trades. Each must clear the fees.",
    "The bot trades: every buy is followed by a sell one step higher, and the reverse.",
    "You stay in control: safety limits, practice mode, and Stop cancels the bot's orders.",
  ],
  fields: [
    { key: "coin", label: "Market", type: "market", kind: "any", group: "Market", help: "Perps (BTC-PERP) or spot pairs (HYPE/USDC)." },
    { key: "lower", label: "Lowest price", type: "number", unit: "USDC", min: 0, group: "Range", help: "The bottom of the range. Set it below the current price." },
    { key: "upper", label: "Highest price", type: "number", unit: "USDC", min: 0, group: "Range", help: "The top of the range. Set it above the current price." },
    { key: "grids", label: "Number of grids", type: "number", min: 2, max: 150, step: 1, group: "Range", help: "Price steps between the lowest and highest price." },
    {
      key: "spacing",
      label: "Spacing",
      type: "select",
      group: "Range",
      options: [
        { value: "geometric", label: "Same % between lines (geometric)" },
        { value: "arithmetic", label: "Same $ between lines (arithmetic)" },
      ],
    },
    { key: "investment", label: "Investment", type: "number", unit: "USDC", min: 0, group: "Size", help: "USDC the grid uses. On perps this is margin; size = investment × leverage." },
    { key: "leverage", label: "Leverage (perps)", type: "number", unit: "×", min: 1, max: 50, step: 1, group: "Size", help: "Spot grids ignore it. Lower leverage keeps liquidation further away." },
    {
      key: "direction",
      label: "Direction (perps)",
      type: "select",
      group: "Size",
      options: [
        { value: "neutral", label: "Neutral: no starting position" },
        { value: "long", label: "Long: buy first, profit if price rises" },
        { value: "short", label: "Short: sell first, profit if price falls" },
      ],
      help: "Spot grids always buy the coins they will sell above the price.",
    },
    {
      key: "outOfRange",
      label: "If the price leaves the range",
      type: "select",
      group: "Size",
      options: [
        { value: "wait", label: "Keep the orders and wait" },
        { value: "stop", label: "Stop the bot" },
      ],
      help: "Waiting keeps the grid in place in case the price comes back.",
    },
  ],
  defaults: { coin: "BTC", lower: 55_000, upper: 65_000, grids: 20, spacing: "geometric", investment: 500, leverage: 3, direction: "neutral", outOfRange: "wait" },
  validate: validateGrid,
  create: () => new GridStrategy(),
  intervalMs: 4000,
  riskDefaults: { maxLossUsd: 0, closeOnStop: false },
};
