# Hypr Grid Bot

A free desktop app for Mac, Windows and Linux that runs a grid bot on any Hyperliquid perp or spot market from your
own computer. Made by [Hypr Markets](https://app.hypr.markets/downloads).

## What it does

- **Buys low and sells high inside a range.** You pick the lowest and highest price and the number of grids. The bot
  places a buy on every grid line below the price and a sell on every line above it. After a buy fills it places a
  sell one line higher, and after a sell fills a buy one line lower. Each completed pair earns the gap between the two
  lines, less fees.
- **Perps or spot.** Neutral perp grids start with no position; long grids buy the coins they will sell above the
  price; short grids sell first. Spot grids always buy the coins they will sell.
- **Same-% or same-$ spacing** between lines.
- **Checks your settings.** It refuses orders under Hyperliquid's $10 minimum and grids closer together than the
  fees on a round trip.
- **Out of range:** keep the orders and wait, or stop the bot.

A grid earns most when the price moves back and forth. A strong trend leaves it holding a one-sided position.

## Download

| System  | File |
| ------- | ---- |
| Mac     | [Hypr-Grid-Bot-mac.dmg](https://github.com/hypr-markets/hypr-grid-bot/releases/latest/download/Hypr-Grid-Bot-mac.dmg) |
| Windows | [Hypr-Grid-Bot-windows-setup.exe](https://github.com/hypr-markets/hypr-grid-bot/releases/latest/download/Hypr-Grid-Bot-windows-setup.exe) |
| Linux   | [Hypr-Grid-Bot-linux.AppImage](https://github.com/hypr-markets/hypr-grid-bot/releases/latest/download/Hypr-Grid-Bot-linux.AppImage) |

The builds are not code-signed yet. On Windows, if SmartScreen warns you, choose **More info**, then **Run anyway**.
On a Mac, open the app once, choose **Done** when macOS says it cannot verify it, then go to **System Settings >
Privacy & Security** and choose **Open Anyway**.

## Connecting your account

The app never asks for your wallet's private key or seed phrase.

1. The app makes a new trading key on your computer and keeps it encrypted with your system's key store.
2. You approve that key on [app.hypr.markets/tools/connect](https://app.hypr.markets/tools/connect) with your own
   wallet. Hyperliquid lets an approved trading key (an "API wallet") place and cancel orders only: **it cannot
   withdraw or transfer your funds.**
3. You can remove the key at any time on [app.hyperliquid.xyz/API](https://app.hyperliquid.xyz/API), or choose
   **Forget this key** in the app.

## Fees

The app is free. Every live order includes the Hypr Markets builder fee of **0.05%** of the order value, paid to
builder address `0xeA6Ffd17204a06133a91482B15A185CfAD5E743a`, on top of Hyperliquid's own trading fees. You approve it
once on Hyperliquid when you connect; Hyperliquid will not charge it otherwise. The fee is set in
[`packages/core/src/builder.ts`](packages/core/src/builder.ts). Practice mode charges nothing real.

## Practice mode

Live Hyperliquid prices, pretend money ($10,000 to start), the same fees the live app pays. Nothing is signed or sent.
Fills are simulated simply (a resting order fills when the price reaches it), so live results will differ.

## Safety

- Safety limits in code: stop after a loss, largest order, largest position per market.
- **Stop** cancels the bot's orders; you can also close its positions at market.
- The bot runs while the app is open (it keeps running in the background from the tray or menu bar). Orders already on
  Hyperliquid stay there when the app closes.

## Build from source

Requires Node.js 20 or later.

```
npm install
npm test
npm start            # build and open the app
npm run package      # make an installer for this computer in apps/grid-bot/release
```

## Risks

Trading with leverage can lose money quickly, including more than you expected. A grid in a trending market holds a
losing position, and a leveraged perp grid can be liquidated. Practice results are not a forecast. This app is a
tool, not financial advice; you are responsible for your settings and trades. Hyperliquid may not be available where
you live.

## License

MIT
