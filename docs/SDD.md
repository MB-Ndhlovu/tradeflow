# TradeFlow — System Design Document

**Version:** 1.0  
**Author:** Malibongwe Ndhlovu  
**Date:** 2025-04-27  
**Status:** Draft  
**Project:** TradeFlow — AI-Powered Trading Journal

---

## 1. OVERVIEW

### 1.1 Purpose
This document specifies the high-level architecture, module design, data flow, and interface contracts for TradeFlow — an AI-powered trading journal web application.

### 1.2 Scope
Covers the complete system from data entry through to AI analysis output. Excludes: multi-device sync, brokerage integration, payment processing.

### 1.3 Design Goals
- **Speed:** Trade entry in under 30 seconds
- **Simplicity:** No account creation, no backend dependency
- **Intelligence:** Pattern detection that humans miss
- **Portability:** Open source, MIT licensed, easy to fork and self-host

---

## 2. SYSTEM ARCHITECTURE

### 2.1 Architecture Pattern: Layered Client-Side SPA

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│           (React Components + Tailwind CSS)                 │
│                                                             │
│  TradeEntry.tsx  │  Dashboard.tsx  │  AIReview.tsx        │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    BUSINESS LOGIC LAYER                      │
│              (React Hooks + Utility Functions)               │
│                                                             │
│  useTrades.ts  │  analytics.ts  │  ai.ts                  │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                      DATA LAYER                              │
│              (LocalStorage + Zo API Client)                  │
│                                                             │
│  LocalStorageAdapter  │  ZoAIClient                        │
└─────────────────────────┬───────────────────────────────────┘
                          │
              ┌───────────┴───────────┐
              ▼                       ▼
     ┌──────────────┐      ┌──────────────┐
     │  Browser     │      │   Zo AI      │
     │  LocalStorage│      │   API        │
     └──────────────┘      └──────────────┘
```

### 2.2 Module Decomposition

| Module | Responsibility | Public API |
|--------|---------------|------------|
| `TradeEntry` | Capture and validate trade data | `onSubmit(trade: TradeInput)` |
| `useTrades` | CRUD operations on trades in LocalStorage | `trades`, `addTrade()`, `deleteTrade()`, `exportData()`, `importData()` |
| `analytics` | Calculate P&L, win rate, R:R, emotion stats | `computeStats(trades: Trade[]): Stats` |
| `ai.ts` | Build prompts, call Zo API, parse responses | `getAIReview(trades: Trade[]): Promise<AIReview>` |
| `Dashboard` | Render analytics charts and metrics | — (receives computed stats as props) |
| `AIReview` | Render AI coaching output | — (receives AIReview as props) |

---

## 3. DATA FLOW DIAGRAMS

### 3.1 Trade Logging Flow

```
Trader                    App                      LocalStorage
  │                        │                            │
  │── Open app ───────────▶│                            │
  │                        │                            │
  │── Fill form ──────────▶│                            │
  │                        │── Validate ───────────────▶│
  │                        │                            │
  │── Tap "Log Trade" ────▶│                            │
  │                        │── compute P&L, R:R ───────▶│
  │                        │                            │
  │                        │── saveTrade() ───────────▶│
  │                        │                            │
  │◀─ Success toast ──────│                            │
```

### 3.2 AI Review Flow

```
Trader                    App                      Zo API              AI Model
  │                        │                        │                     │
  │── Tap "Get AI Review" ─▶│                        │                     │
  │                        │── rate limit check ───▶│                     │
  │◀─ wait spinner ───────│                        │                     │
  │                        │── build prompt ───────▶│                     │
  │                        │                        │── forward ────────▶│
  │                        │                        │◀─ analysis ─────────│
  │                        │◀─ AIReview object ─────│                     │
  │◀─ render insights ─────│                        │                     │
```

### 3.3 Analytics Computation Flow

```
Raw Trades (LocalStorage)
         │
         ▼
computeStats()
         │
    ┌────┴────────────┐
    │  Compute:       │
    │  - totalPnL     │
    │  - winRate      │
    │  - avgRRR       │
    │  - emotionFreq  │
    │  - mistakeFreq  │
    │  - equityCurve  │
    └────┬────────────┘
         │
         ▼
   Stats Object ──▶ Dashboard Component
```

---

## 4. DATABASE DESIGN

### 4.1 LocalStorage Schema

**Key:** `tradeflow_v1`

```typescript
interface AppState {
  userId: string;         // UUID v4, auto-generated on first visit
  groupId: string | null; // Optional group membership
  trades: Trade[];         // Ordered array of trade objects
  lastAiReview: string | null; // ISO-8601 timestamp
  groupMembers: GroupMember[]; // Only if groupId is set
}

interface Trade {
  id: string;             // UUID v4
  asset: string;          // e.g., "BTC/USD"
  type: "long" | "short";
  entryPrice: number;
  exitPrice: number;
  size: number;
  emotion: Emotion;
  plan: PlanAdherence;
  mistake: Mistake;
  notes: string | null;
  timestamp: string;      // ISO-8601
  pnl: number;            // Calculated: (exit - entry) × size × direction
  rrr: number;            // Calculated: reward / risk
  outcome: "win" | "loss" | "breakeven";
}

type Emotion = "calm" | "focused" | "euphoric" | "anxious" | "revenge" | "fomo" | "confident" | "impulsive" | "tired" | "greedy";
type PlanAdherence = "followed" | "improvised";
type Mistake = "overleveraged" | "ignored-plan" | "chased-entry" | "early-exit" | "late-entry" | "no-stop-loss" | "fomo" | "revenge-trade" | "size-too-big" | "improvised";
```

### 4.2 State Transition Diagram

```
[No Data] ──first trade──▶ [Active Trader]
                               │
                               │ delete all trades
                               ▼
                         [No Data]

[No Group] ──create/join──▶ [In Group]
                               │
                               │ leave group
                               ▼
                         [No Group]

[No AI Review] ──request──▶ [AI Review Ready]
                               │
                               │ 1 hour passes OR new trades added
                               ▼
                         [Review Stale] ──request──▶ [AI Review Ready]
```

---

## 5. INTERFACE SPECIFICATIONS

### 5.1 Component: TradeEntry

**Props:** None (self-contained)

**State:** Local form state only

**Behavior:**
- Validates all required fields before enabling submit
- Calculates P&L preview in real-time as user types prices
- On submit: creates trade object, calls `addTrade()`, shows toast, resets form

**Fields:**
| Field | Type | Validation |
|-------|------|------------|
| Asset | Text input | Required, non-empty |
| Direction | Toggle (Long/Short) | Required |
| Entry Price | Number input | Required, > 0 |
| Exit Price | Number input | Required, > 0 |
| Size | Number input | Required, > 0 |
| Emotion | Single-select button group | Required, one tap |
| Plan | Toggle (Followed/Improvised) | Required |
| Mistake | Single-select button group | Required, one tap |
| Notes | Textarea (optional) | Max 280 chars |

### 5.2 Hook: useTrades

```typescript
interface UseTradesReturn {
  trades: Trade[];
  addTrade: (trade: Omit<Trade, "id" | "timestamp" | "pnl" | "rrr" | "outcome">) => void;
  deleteTrade: (id: string) => void;
  clearAll: () => void;
  exportData: () => string; // JSON string of full AppState
  importData: (json: string) => boolean; // returns false if invalid
  totalPnL: number;
  winRate: number;
}
```

### 5.3 Utility: analytics.ts

```typescript
interface Stats {
  totalPnL: number;
  winRate: number;
  avgRRR: number;
  largestWin: number;
  largestLoss: number;
  mostFrequentEmotion: Emotion;
  mostFrequentMistake: Mistake;
  equityCurve: { date: string; cumulativePnL: number }[];
  tradesByAsset: Record<string, { count: number; pnl: number }>;
  tradesByDay: Record<string, Trade[]>;
}

function computeStats(trades: Trade[], timeFilter?: "7d" | "30d" | "all"): Stats;
```

### 5.4 Utility: ai.ts

```typescript
interface AIReview {
  insights: string[3];
  behavioralPattern: string;
  recommendations: string[2];
  generatedAt: string; // ISO-8601
}

async function getAIReview(trades: Trade[], apiKey: string): Promise<AIReview>;

function buildPrompt(trades: Trade[]): string;
// Builds a structured prompt from the last 30 trades for the LLM
```

---

## 6. ARCHITECTURE DECISIONS

### 6.1 Client-Side Only (No Backend)
**Decision:** No backend server, all data in browser LocalStorage.  
**Rationale:** Zero infrastructure cost, no privacy concerns, no account needed.  
**Consequence:** No multi-device sync in v1.0. Data export/import is the workaround.

### 6.2 Zo AI Over External API
**Decision:** AI features route through Zo's built-in API (`/zo/ask`).  
**Rationale:** No API key management for users. Cost covered by subscription.  
**Consequence:** AI features work only when Zo session is active. No offline AI.

### 6.3 LocalStorage Over IndexedDB
**Decision:** Use `localStorage` instead of `IndexedDB`.  
**Rationale:** Simpler API, sufficient for trade-sized dataset (< 10,000 records).  
**Consequence:** 5–10MB storage limit. For very active traders, may need migration path.

### 6.4 Single-File Component Architecture
**Decision:** Keep App.tsx monolithic rather than splitting into many small files.  
**Rationale:** Fast iteration, fewer files to manage in early stage.  
**Consequence:** Refactor into proper component structure at v2.0.

---

## 7. SEQUENCE DIAGRAMS

### 7.1 Sequence: Log Trade

```
Actor: Trader
Control: TradeEntry Component
Entity: useTrades hook → LocalStorage

Trader       TradeEntry       useTrades      LocalStorage
  │                │               │               │
  │── Fill form ───▶│               │               │
  │                │               │               │
  │── Tap Submit ──▶│               │               │
  │                │── addTrade() ─▶│               │
  │                │               │── setItem() ──▶│
  │                │               │◀─ OK ───────────│
  │                │◀─ success ────│               │
  │◀─ Toast shown ─│               │               │
```

### 7.2 Sequence: Request AI Review

```
Actor: Trader
Control: AIReview Component
Boundary: ai.ts
Entity: Zo API

Trader      AIReview        ai.ts          Zo API         LLM
  │            │             │               │             │
  │── Tap button ──▶│        │               │             │
  │            │── check rate limit ──▶│     │             │
  │◀─ spinner ──│             │               │             │
  │            │── buildPrompt() ──▶│    │             │
  │            │── POST /zo/ask ─────────────────▶│     │
  │            │               │               │── forward ─▶│
  │            │               │               │◀─ response ─│
  │            │◀─ AIReview ───────────────────│             │
  │◀─ render ──│             │               │             │
```

---

## 8. ERROR HANDLING

### 8.1 Error Cases

| Scenario | Handling |
|----------|----------|
| Invalid trade input | Inline field validation, disable submit |
| localStorage full | Show warning + offer data export |
| AI review rate limited | Show countdown timer |
| AI API fails | Show retry button + cached last review if available |
| Import JSON malformed | Toast: "Invalid file format" |
| Group invite code invalid | Toast: "Code not found — check and try again" |

### 8.2 Empty States

| Screen | Empty State Message |
|--------|---------------------|
| Dashboard (no trades) | "No trades yet. Log your first trade to see your stats." |
| AI Review (no trades) | "Log at least 5 trades before requesting an AI review." |
| Leaderboard (no group) | "Create or join a group to see how you stack up." |

---

## 9. ACCEPTANCE CRITERIA

| ID | Criterion | Test Method |
|----|-----------|--------------|
| AC-1 | Trade entry completes in ≤ 30 seconds | Timer test: fill form + submit |
| AC-2 | All 5 required fields validated | Submit with empty fields, verify error |
| AC-3 | P&L auto-calculated correctly | Enter known values, verify output |
| AC-4 | Dashboard renders < 2s with 100 trades | Performance profiling in Chrome DevTools |
| AC-5 | AI review returns structured 3-insight format | Submit review, verify response structure |
| AC-6 | Data survives page refresh | Log trade, reload page, verify trade persists |
| AC-7 | Export produces valid JSON | Export, re-import, verify trade count matches |
| AC-8 | Mobile responsive at 375px width | Chrome device mode 375px, no horizontal scroll |

---

## 10. FUTURE ARCHITECTURE CONSIDERATIONS

### 10.1 Multi-Device Sync (v2.0)
Current LocalStorage architecture must be replaced. Recommended:
- Use a lightweight backend (Supabase / Cloudflare Workers + D1)
- User auth via magic link (no passwords)
- Trade data syncs to cloud, conflict resolution via last-write-wins

### 10.2 Broker Integration (v2.0)
- Connect to broker APIs (Tradovate, Tradovate, Interactive Brokers)
- Auto-import trades via webhooks
- Requires OAuth2 flows and financial data privacy compliance

### 10.3 Mobile Native (v3.0)
- React Native or Capacitor wrapper for iOS/Android
- Enables offline-first with background sync
- Push notifications for daily AI review reminders

---

*Document Version: 1.0 — Draft for review*
*Next: Move to Technical Design Document for module-level specs*