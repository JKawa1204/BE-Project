# QuantEdge - AI-Driven Portfolio Analytics Platform

## Overview

A full-stack quantitative finance and portfolio analytics platform built as a React + Vite frontend with an Express backend and PostgreSQL database. Implements financial engineering, machine learning models, options analytics, portfolio optimization, and risk management tools.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React 19 + Vite + Tailwind CSS
- **Charts**: Recharts
- **World Map**: react-simple-maps
- **Icons**: lucide-react
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/              # Express API server
│   │   └── src/
│   │       ├── lib/
│   │       │   ├── finance.ts   # All financial math (BS, Greeks, ARIMA, LSTM, XGBoost, GARCH, etc.)
│   │       │   └── marketData.ts # Yahoo Finance data fetching + synthetic data fallback
│   │       └── routes/          # All API route handlers
│   │           ├── portfolio.ts
│   │           ├── analytics.ts
│   │           ├── optimization.ts
│   │           ├── risk.ts
│   │           ├── market.ts
│   │           ├── backtesting.ts
│   │           ├── news.ts
│   │           └── stress.ts
│   └── quant-platform/          # React + Vite frontend
│       └── src/
│           ├── pages/           # All 11 platform pages
│           └── components/      # Layout, UI components
├── lib/
│   ├── api-spec/openapi.yaml    # Full OpenAPI 3.1 spec
│   ├── api-client-react/        # Generated React Query hooks
│   ├── api-zod/                 # Generated Zod schemas
│   └── db/src/schema/           # Drizzle schema (portfolio_assets table)
```

## Platform Modules

1. **Dashboard** - Portfolio overview: value, P&L, Sharpe ratio, volatility, beta, equity curve, allocation chart
2. **Portfolio** - Add/remove stocks and options. Live price updates via Yahoo Finance
3. **Stock Analysis** (/analysis/:symbol) - Price charts, volume, technical indicators (RSI, MACD, Bollinger Bands, ATR), ML predictions from ARIMA/LSTM/XGBoost
4. **Options Analytics** - Black-Scholes pricing, all Greeks (Delta/Gamma/Theta/Vega/Rho), mispricing detection (overpriced/underpriced)
5. **Volatility Forecasting** - GARCH model, historical vs implied vs forecasted volatility comparison
6. **Portfolio Optimization** - Mean-Variance, Max Sharpe Ratio, Risk Parity; efficient frontier chart; buy/sell/hold recommendations
7. **Risk Engine** - VaR 95/99, CVaR, Sharpe, Sortino, Beta, Max Drawdown, Information Ratio
8. **Market Regime Detection** - Bull/Bear/High Volatility/Sideways using trend, volatility, momentum signals
9. **Backtesting** - Test strategies (ML Prediction, Moving Average, RSI, Buy & Hold) with equity curve, Sharpe, win rate
10. **News Intelligence** - Interactive world map, click country → financial news with NLP sentiment (positive/negative/neutral)
11. **Stress Testing** - Simulate Market Crash, Volatility Spike, Rate Hike/Cut, Recession, Tech Selloff

## Financial Models Implemented

- **Black-Scholes** model (call/put pricing)
- **Option Greeks** (Delta, Gamma, Theta, Vega, Rho) via closed-form
- **Implied Volatility** via Newton-Raphson iteration
- **ARIMA** price prediction (AR(1) + drift)
- **LSTM** prediction (exponentially weighted trend + momentum)
- **XGBoost** prediction (SMA/RSI trend ensemble)
- **GARCH(1,1)** volatility forecasting
- **Market Regime Detection** (trend + volatility + momentum clustering)
- **Monte Carlo** inspired efficient frontier sampling
- **VaR/CVaR** (historical simulation)
- **Max Drawdown, Sharpe, Sortino, Beta, Information Ratio**

## Database

Single table: `portfolio_assets` (id, asset_name, asset_type, symbol, quantity, buy_price, current_price, created_at)

## API Routes

- `GET /api/portfolio` — list assets
- `POST /api/portfolio` — add asset
- `DELETE /api/portfolio/:id` — remove asset
- `GET /api/portfolio/summary` — dashboard metrics
- `GET /api/analytics/stock/:symbol?period=1y` — stock analysis + ML predictions
- `POST /api/analytics/options` — Black-Scholes + Greeks
- `GET /api/analytics/volatility/:symbol` — GARCH forecast
- `POST /api/optimization` — portfolio optimization
- `POST /api/risk` — risk metrics
- `GET /api/market/regime/:symbol` — regime detection
- `POST /api/backtesting` — strategy backtest
- `GET /api/news?country=US` — news with sentiment
- `POST /api/stress-test` — stress scenarios

## Running Locally

```bash
pnpm install
pnpm --filter @workspace/db run push   # migrate DB
# Workflows auto-start via Replit
```

## Data

Live data fetched from Yahoo Finance API. Falls back to realistic synthetic data if Yahoo Finance is unavailable.
