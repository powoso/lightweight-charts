# Trading Terminal Demo

A professional trading terminal built with [TradingView Lightweight Charts](https://github.com/nicenathapong/lightweight-charts). Features candlestick charts, technical indicators, drawing tools, a simulated order book, dark/light themes, and chart state export/import — all running locally with generated sample data. No API keys required.

![Dark Theme](https://img.shields.io/badge/theme-dark-1e222d) ![Light Theme](https://img.shields.io/badge/theme-light-ffffff)

## Features

- **Candlestick chart** with volume overlay and real-time price simulation (1-second ticks)
- **6 technical indicators** — SMA, EMA, RSI, MACD, Bollinger Bands, VWAP
  - RSI and MACD render in their own separate panes with reference lines
- **5 drawing tools** — Trend Line, Horizontal Line, Fibonacci Retracement, Rectangle, Text Annotation
  - Managed via sidebar panel with select/delete
- **Simulated order book** — 10-level bid/ask depth with visual depth bars
- **7 timeframes** — 1m, 5m, 15m, 1H, 4H, 1D, 1W
- **Dark / Light theme** toggle
- **Export** — PNG screenshot or JSON chart state
- **Import** — Restore chart state from a previously exported JSON file
- **Performance metrics** — Data load time and indicator render time displayed in the Info panel

## Prerequisites

- **macOS** (also works on Linux and Windows)
- **Node.js** 18 or later
- **npm** (comes with Node.js)

### Installing Node.js on macOS

If you don't have Node.js installed, pick one of these options:

**Option A — Homebrew (recommended):**
```bash
brew install node
```

**Option B — Official installer:**

Download the macOS `.pkg` from https://nodejs.org (LTS version recommended) and run the installer.

**Option C — nvm (Node Version Manager):**
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install 22
```

Verify installation:
```bash
node --version   # should print v18.x or later
npm --version    # should print 9.x or later
```

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/powoso/lightweight-charts.git
cd lightweight-charts
git checkout claude/trading-terminal-demo-H0F8D
cd trading-terminal-demo

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Vite will print a local URL in the terminal. If port 5173 is busy, it automatically picks the next available one — just check the terminal output for the actual URL and open it in your browser.

## Usage

### Toolbar

| Control | Action |
|---------|--------|
| **1m / 5m / ... / 1W** | Switch timeframe — regenerates sample data |
| **Indicators** | Dropdown to toggle SMA, EMA, RSI, MACD, Bollinger, VWAP |
| **/ — F ▢ T** | Drawing tools — click on chart to place points |
| **Clear** | Remove all drawings |
| **Export** | Open export modal (screenshot or JSON) |
| **◑** | Toggle dark/light theme |

### Drawing Tools

1. Select a tool from the toolbar (it highlights blue when active)
2. **Single-click tools** (H-Line, Text): click once on the chart
3. **Two-click tools** (Trend Line, Fibonacci, Rectangle): click start point, then end point
4. Manage drawings in the **Drawings** tab of the right sidebar
5. Click a drawing to select it; click the **×** to delete

### Sidebar Tabs

- **Order Book** — Simulated 10-level bid/ask depth, updates every second
- **Drawings** — List of active drawings with select/delete
- **Info** — Chart metadata, active indicators, performance metrics

### Export / Import

1. Click **Export** in the header
2. Choose **Screenshot (PNG)** or **Export Chart State (JSON)**
3. To restore: click **Import Chart State (JSON)** and select a previously saved `.json` file

## Build for Production

```bash
npm run build
```

Output goes to `dist/`. Serve it with any static file server:

```bash
npm run preview
# or
npx serve dist
```

## Project Structure

```
trading-terminal-demo/
├── index.html                      # Main HTML with all styles
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.ts                     # Application entry point
    └── plugins/
        ├── indicators/             # Technical indicator calculations
        │   ├── helpers.ts          # Shared math utilities
        │   ├── types.ts            # IndicatorDataPoint type
        │   ├── sma.ts              # Simple Moving Average
        │   ├── ema.ts              # Exponential Moving Average
        │   ├── rsi.ts              # Relative Strength Index
        │   ├── macd.ts             # MACD (Moving Average Convergence Divergence)
        │   ├── bollinger-bands.ts  # Bollinger Bands
        │   └── vwap.ts             # Volume Weighted Average Price
        ├── drawing-tools/          # Interactive drawing tools
        │   ├── types.ts            # Drawing types and interfaces
        │   └── drawing-manager.ts  # CRUD, selection, hit testing, serialization
        ├── performance/            # Data generation
        │   └── data-generator.ts   # Candle and line data generators
        └── export-sharing/         # Chart state serialization
            └── chart-exporter.ts   # Create, export, import, validate chart state
```

## License

MIT
