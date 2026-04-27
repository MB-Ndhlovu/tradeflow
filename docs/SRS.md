# TradeFlow — Software Requirements Specification

**Version:** 1.0  
**Author:** Malibongwe Ndhlovu  
**Date:** 2025-04-27  
**Status:** Draft  
**Project:** TradeFlow — AI-Powered Trading Journal

---

## 1. INTRODUCTION

### 1.1 Purpose
TradeFlow is a mobile-first web application that enables retail traders to log trades in under 30 seconds, automatically detect behavioral patterns, and receive AI-driven coaching to improve discipline and profitability.

### 1.2 Scope
The system covers trade logging, behavioral analytics, AI pattern detection, and group performance tracking. No brokerage integration is included in v1.0.

### 1.3 Definitions

| Term | Definition |
|------|------------|
| Trade | A single buy/sell event with entry and exit metadata |
| R:R | Risk-to-Reward ratio for a given trade |
| Emotion Tag | A one-tap emotional state capture (euphoric, anxious, revenge, calm, etc.) |
| Equity Curve | A line graph showing cumulative P&L over time |
| AI Review | An LLM-driven analysis of the trader's behavioral patterns |
| Free Tier | User-level with unlimited trades, core analytics, and 1 AI review/month |
| Paid Tier | Subscription tier unlocking unlimited AI reviews and advanced insights |

---

## 2. SYSTEM OVERVIEW

### 2.1 Context Diagram
```
┌──────────────────────────────────────────────────────────────────┐
│                          USER                                    │
│   (Trader logs trades, reviews AI insights, tracks performance)  │
└─────────────────────────┬────────────────────────────────────────┘
                          │
                          │ Trade data, emotion tags, AI prompts
                          ▼
┌──────────────────────────────────────────────────────────────────┐
│                      TradeFlow App                               │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ Log Module  │  │Analytics Mod │  │   AI Coaching Module   │ │
│  │ (Entry/    │  │(Dashboard /   │  │ (Pattern Detection /   │ │
│  │  Storage)  │  │  EquityCurve) │  │  Behavioral Insights)   │ │
│  └──────┬──────┘  └──────┬───────┘  └───────────┬────────────┘ │
│         │               │                      │               │
│         └───────────────┼──────────────────────┘               │
│                         │                                       │
│                  ┌───────▼───────┐                               │
│                  │ LocalStorage  │                               │
│                  │  (JSON-based  │                               │
│                  │  per-browser) │                               │
│                  └───────────────┘                               │
└──────────────────────────────────────────────────────────────────┘
                          │
                          │ (Optional) AI prompts via Zo API
                          ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Zo AI Integration Layer                        │
│          (Pattern analysis, behavioral coaching)                │
└──────────────────────────────────────────────────────────────────┘
```

### 2.2 User Characteristics

| Persona | Description |
|---------|-------------|
| Solo Trader | Logs personal trades, uses AI review for self-improvement |
| Group Trader | Shares performance with friends via leaderboard |
| Power User | Uses all features daily, exports data for backtesting |

### 2.3 Assumptions and Dependencies
- Users access the app via mobile browser (Chrome/Safari primary)
- No backend server required — all trade data persists in browser LocalStorage
- AI Review runs via Zo API integration (internet connection required)
- No multi-device sync in v1.0 — data is per-browser

---

## 3. FUNCTIONAL REQUIREMENTS

### 3.1 Module: Trade Logging

**FR-3.1.1** The system SHALL accept a trade entry in 5 fields or fewer, completable in under 30 seconds.

**FR-3.1.2** The system SHALL store each trade with the following attributes:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Auto | Unique identifier |
| asset | String | Yes | Ticker/asset name (e.g., "BTC/USD") |
| type | Enum | Yes | "long" or "short" |
| entryPrice | Number | Yes | Price at entry |
| exitPrice | Number | Yes | Price at exit |
| size | Number | Yes | Position size |
| emotion | Enum | Yes | One tap emotion tag |
| plan | Enum | Yes | "followed" or "improvised" |
| mistake | Enum | Yes | Single worst mistake tag |
| notes | String | No | Free-text notes |
| timestamp | DateTime | Auto | Auto-generated at entry |
| pnl | Number | Auto | Calculated: (exit - entry) × size |

**FR-3.1.3** The system SHALL automatically calculate trade outcome as win/loss/breakeven based on pnl sign.

**FR-3.1.4** The system SHALL automatically calculate R:R ratio using the planned risk from entry.

**FR-3.1.5** The system SHALL display the total number of logged trades per user.

### 3.2 Module: Analytics Dashboard

**FR-3.2.1** The system SHALL display:
- Total P&L (absolute and percentage)
- Win rate (%)
- Average R:R ratio
- Largest win and largest loss
- Most frequent emotion tag
- Most common mistake tag

**FR-3.2.2** The system SHALL display a trade history table showing the 10 most recent trades.

**FR-3.2.3** The system SHALL display P&L breakdown by asset.

**FR-3.2.4** The system SHALL display an equity curve chart (cumulative P&L over time).

**FR-3.2.5** The system SHALL filter analytics by time range: Last 7 days, Last 30 days, All time.

### 3.3 Module: AI Review

**FR-3.3.1** The system SHALL send the user's trade history to the AI coaching module on request.

**FR-3.3.2** The AI coaching module SHALL analyze:
- Most common emotional state during losing trades
- Whether following a plan correlates with winning
- Time-of-day or day-of-week patterns (if timestamp data supports it)
- Streak behavior (consecutive wins/losses)
- The single most damaging behavioral pattern

**FR-3.3.3** The AI coaching module SHALL return a structured weekly summary with:
- Top 3 insights
- Top behavioral pattern identified
- 2 actionable recommendations

**FR-3.3.4** The system SHALL rate-limit AI reviews to prevent abuse (1 request per hour).

### 3.4 Module: Group Leaderboard

**FR-3.4.1** The system SHALL allow users to create or join a trading group with a unique invite code.

**FR-3.4.2** The system SHALL display a leaderboard ranking group members by total P&L.

**FR-3.4.3** Group data SHALL sync via a shared JSON payload exported/imported manually (no real-time sync in v1.0).

### 3.5 Module: User Management

**FR-3.5.1** The system SHALL require no account creation — user is identified by browser localStorage.

**FR-3.5.2** The system SHALL allow data export as JSON for backup.

**FR-3.5.3** The system SHALL allow data import from JSON to restore trades.

---

## 4. NON-FUNCTIONAL REQUIREMENTS

### 4.1 Usability
- Trade entry MUST be completable in under 30 seconds
- App MUST be mobile-first (350px–428px primary breakpoint)
- All interactive elements MUST have touch target ≥ 44px

### 4.2 Performance
- Page load MUST be under 2 seconds on 4G connection
- No AI calls on initial page load (defer to user action)

### 4.3 Security
- All trade data stored client-side only
- No PII collected or transmitted
- No third-party analytics or tracking scripts

### 4.4 Compatibility
- Supported browsers: Chrome 110+, Safari 16+, Firefox 110+
- No IE11 support required

### 4.5 Accessibility
- All form inputs MUST have visible labels
- Color contrast ratio ≥ 4.5:1 for text elements

---

## 5. DATA MODEL

### 5.1 Entity Relationship Diagram

```
┌─────────────────────┐
│       USER          │
│ (browser-based)    │
│                     │
│ - userId: UUID      │
│ - groupId: String?  │
└──────────┬──────────┘
           │ 1:N
           ▼
┌─────────────────────┐       1:N       ┌─────────────────┐
│       TRADE         │────────────────│   EMOTION_TAG   │
│                     │               │   (Enum value)  │
│ - id: UUID          │               └─────────────────┘
│ - asset: String     │
│ - type: Enum        │       1:N       ┌─────────────────┐
│ - entryPrice        │─────────────────│   MISTAKE_TAG   │
│ - exitPrice         │               │   (Enum value)  │
│ - size              │               └─────────────────┘
│ - emotion: Enum     │
│ - plan: Enum        │
│ - mistake: Enum     │
│ - notes: String?    │
│ - timestamp         │
│ - pnl: Number       │
│ - rrr: Number       │
└─────────────────────┘

┌─────────────────────┐
│       GROUP         │
│                     │
│ - inviteCode: String│
│ - memberCount       │
└─────────────────────┘
```

### 5.2 LocalStorage Schema

```json
{
  "tradeflow_v1": {
    "userId": "uuid-v4",
    "groupId": "string | null",
    "trades": [Trade],
    "lastAiReview": "ISO-8601 timestamp | null"
  }
}
```

---

## 6. USER INTERFACE SPECIFICATION

### 6.1 Screen Structure

| Screen | Route | Purpose |
|--------|-------|---------|
| Log | /trading-journal | Primary trade entry screen |
| Dashboard | /trading-journal (tab) | Analytics and performance overview |
| AI Review | /trading-journal (tab) | AI-generated behavioral coaching |

### 6.2 Layout Structure
- **Navigation:** Bottom tab bar (Log | Dashboard | AI Review)
- **Header:** App name + group invite button (top-right)
- **Content Area:** Scrollable, full-width, mobile-optimized
- **Footer:** None (tab bar serves as primary nav)

### 6.3 Color Palette

| Usage | Color | Hex |
|-------|-------|-----|
| Primary | Deep Blue | #1E40AF |
| Secondary | Slate | #334155 |
| Accent (Win) | Emerald | #059669 |
| Accent (Loss) | Red | #DC2626 |
| Background | Off-white | #F8FAFC |
| Card Background | White | #FFFFFF |
| Text Primary | Near Black | #0F172A |
| Text Secondary | Gray | #64748B |

### 6.4 Typography
- **Font:** System default (Inter fallback)
- **Headings:** 20px bold
- **Body:** 16px regular
- **Labels:** 14px medium
- **Captions:** 12px regular

### 6.5 Component States

| Component | States |
|-----------|--------|
| Trade Entry Button | Default, Loading, Disabled |
| Emotion Tag Button | Default, Selected (highlighted) |
| Tab Button | Default, Active (underlined + bold) |
| Trade Card | Win (green left border), Loss (red left border), Breakeven (gray) |

---

## 7. TECHNICAL ARCHITECTURE

### 7.1 Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS 4 |
| State Management | React useState + LocalStorage |
| Hosting | Zo Space (autoprime.zo.space) |
| AI Integration | Zo API (/zo/ask endpoint) |

### 7.2 Project Structure

```
tradeflow/
├── public/
│   └── index.html
├── src/
│   ├── main.tsx              # React entry point
│   ├── App.tsx               # Root component + tab router
│   ├── components/
│   │   ├── TradeEntry.tsx    # Trade logging form
│   │   ├── Dashboard.tsx     # Analytics view
│   │   ├── AIReview.tsx      # AI coaching view
│   │   └── TradeCard.tsx     # Individual trade display
│   ├── hooks/
│   │   └── useTrades.ts      # Trade CRUD + localStorage
│   ├── types/
│   │   └── index.ts          # TypeScript interfaces
│   └── utils/
│       ├── analytics.ts      # P&L, win rate, R:R calculations
│       └── ai.ts             # AI prompt builder + Zo API call
├── docs/
│   └── SRS.md                # This document
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── PULL_REQUEST_TEMPLATE.md
├── CONTRIBUTING.md
├── README.md
├── LICENSE
├── package.json
├── tsconfig.json
├── vite.config.ts
└── index.html
```

---

## 8. USE CASES

### 8.1 UC-1: Log a Trade
**Actor:** Trader  
**Trigger:** User opens app  
**Steps:**
1. App loads to Log tab (default view)
2. User fills: Asset, Direction (Long/Short), Entry Price, Exit Price, Size
3. User taps one emotion tag (single tap)
4. User selects Plan adherence (followed / improvised)
5. User selects one mistake tag
6. User taps "Log Trade"
7. System calculates P&L, R:R, outcome
8. System saves to LocalStorage
9. System shows success confirmation
10. Form resets for next entry

**Success:** Trade logged in < 30 seconds  
**Failure:** User abandons mid-entry → form state preserved

### 8.2 UC-2: View Analytics
**Actor:** Trader  
**Trigger:** User taps Dashboard tab  
**Steps:**
1. System loads all trades from LocalStorage
2. System calculates: P&L, win rate, avg R:R, emotion frequency, mistake frequency
3. System renders equity curve, metrics cards, and trade history
4. User optionally selects time filter (7d / 30d / all)

**Success:** Dashboard renders within 2 seconds  
**Failure:** No trades → show empty state with prompt to log first trade

### 8.3 UC-3: Request AI Review
**Actor:** Trader  
**Trigger:** User taps "Get AI Review" on AI Review tab  
**Steps:**
1. System checks rate limit (1 per hour)
2. System builds prompt from last 30 trades
3. System calls Zo API with prompt
4. Zo API returns structured analysis
5. System displays: 3 insights, 1 behavioral pattern, 2 recommendations
6. System updates lastAiReview timestamp

**Success:** AI review displayed within 10 seconds  
**Failure:** Rate limited → show countdown to next available review

### 8.4 UC-4: Join Group Leaderboard
**Actor:** Trader + Friends  
**Trigger:** One user generates invite code  
**Steps:**
1. User taps "Create Group" → system generates 6-char invite code
2. User shares code with friends
3. Friends tap "Join Group" → enter code
4. System creates shared group state in LocalStorage
5. Each member manually syncs via JSON export/import (v1.0 limitation)
6. System renders leaderboard sorted by total P&L

**Success:** Leaderboard shows all group members  
**Failure:** Invalid code → show error, retry

---

## 9. FUTURE CONSIDERATIONS

| Feature | Priority | Rationale |
|---------|----------|-----------|
| Multi-broker auto-sync | High | Removes manual entry friction |
| Multi-device sync | High | Enables cross-platform usage |
| Mobile native app | Medium | Better offline support and push notifications |
| Backtesting module | Medium | Aligns with Ben's quant finance interest |
| Community/public leaderboards | Low | Requires auth + moderation |

---

## 10. APPENDIX

### A. Emotion Tag Options
`Calm, Focused, Euphoric, Anxious, Revenge, FOMO, Confident, Impulsive, Tired, Greedy`

### B. Mistake Tag Options
`Overleveraged, Ignored plan, Chased entry, Early exit, Late entry, No stop loss, FOMO, Revenge trade, Size too big, Improvised`

### C. Asset Examples
`BTC/USD, ETH/USD, SPY, AAPL, EUR/USD, XAU/USD, NVDA, TSLA`

---

*Document Version: 1.0 — Draft for review*