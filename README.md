<!-- hypr:header -->
<p align="center">
  <a href="https://hypr.markets?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=logo"><img src="docs/hypr-markets-logo.png" alt="Hypr Markets" width="72" height="72"></a>
</p>

<h1 align="center">Hyperliquid Grid Bot</h1>

<p align="center"><b>Free grid trading bot for Hyperliquid perps and spot.</b><br>Free and open source, for Mac, Windows and Linux. Made by <a href="https://hypr.markets?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=byline">Hypr Markets</a>.</p>

<p align="center">
  <a href="https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/hypr-markets/hyperliquid-grid-bot?label=release&color=9ABFBB"></a>
  <a href="https://github.com/hypr-markets/hyperliquid-grid-bot/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/hypr-markets/hyperliquid-grid-bot/total?color=8FB3D4"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-30343C">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-30343C"></a>
</p>

<p align="center">
  <a href="https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-mac.dmg"><b>Download for Mac</b></a> &nbsp;·&nbsp;
  <a href="https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-windows-setup.exe"><b>Download for Windows</b></a> &nbsp;·&nbsp;
  <a href="https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-linux.AppImage">Linux</a> &nbsp;·&nbsp;
  <a href="https://app.hypr.markets/tools/hyperliquid-grid-bot?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=title">Website</a>
</p>

<p align="center"><img src="docs/screenshot-dashboard.png" alt="Hyperliquid Grid Bot dashboard running in practice mode" width="900"></p>
<!-- /hypr:header -->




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
| Mac     | [Hypr-Grid-Bot-mac.dmg](https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-mac.dmg) |
| Windows | [Hypr-Grid-Bot-windows-setup.exe](https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-windows-setup.exe) |
| Linux   | [Hypr-Grid-Bot-linux.AppImage](https://github.com/hypr-markets/hyperliquid-grid-bot/releases/latest/download/Hypr-Grid-Bot-linux.AppImage) |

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

<!-- hypr:more -->
## Screenshots

<p align="center"><img src="docs/screenshot-welcome.png" alt="Welcome screen: practice mode or connect your Hyperliquid account" width="900"></p>

## More free Hyperliquid tools by Hypr Markets

- [Hyperliquid Copy Trading Bot](https://github.com/hypr-markets/hyperliquid-copy-trading-bot): copy any Hyperliquid wallet or vault automatically.
- [Hyperliquid Trading Bot](https://github.com/hypr-markets/hyperliquid-trading-bot): EMA cross, RSI, breakout and DCA strategies with stop-loss and take-profit.
- [Hyperliquid Martingale & DCA Bot](https://github.com/hypr-markets/hyperliquid-martingale-dca-bot): safety orders, a take-profit that follows the average, and a stop-loss.
- [Hyperliquid Portfolio Rebalancer](https://github.com/hypr-markets/hyperliquid-portfolio-rebalancer): hold a target crypto mix and rebalance automatically.
- [Hyperliquid Funding Rate Arbitrage Bot](https://github.com/hypr-markets/hyperliquid-funding-rate-arbitrage-bot): delta-neutral spot long + perp short that collects funding.
- [Hyperliquid Telegram & Discord Signal Bot](https://github.com/hypr-markets/hyperliquid-telegram-discord-signal-bot): auto-trade Telegram and Discord signals on Hyperliquid.

All apps, guides and calculators: [hypr.markets](https://hypr.markets?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=more) · [Free Hyperliquid tools](https://app.hypr.markets/downloads?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=more) · [Hyperliquid calculators](https://app.hypr.markets/tools?utm_source=github&utm_medium=grid-bot&utm_campaign=readme&utm_content=more)
<!-- /hypr:more -->

## License

MIT
