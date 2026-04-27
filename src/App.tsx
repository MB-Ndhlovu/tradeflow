import { useState, useEffect } from "react";

interface Trade {
  id: string;
  asset: string;
  type: "long" | "short";
  entryPrice: number;
  exitPrice: number;
  size: number;
  direction: "win" | "loss" | "breakeven";
  rrr: number;
  emotions: string[];
  plan: string;
  mistake: string;
  timestamp: number;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
}

export default function TradingJournal() {
  const [view, setView] = useState<"entry" | "dashboard" | "ai">("entry");
  const [trades, setTrades] = useState<Trade[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("tj_trades");
    if (saved) setTrades(JSON.parse(saved));
  }, []);

  function saveTrades(updated: Trade[]) {
    setTrades(updated);
    localStorage.setItem("tj_trades", JSON.stringify(updated));
  }

  function deleteTrade(id: string) {
    saveTrades(trades.filter((t) => t.id !== id));
  }

  const wins = trades.filter((t) => t.direction === "win").length;
  const losses = trades.filter((t) => t.direction === "loss").length;
  const total = trades.length;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "—";

  const pnlByAsset: Record<string, number> = {};
  trades.forEach((t) => {
    const pct = ((t.exitPrice - t.entryPrice) / t.entryPrice) * 100 * (t.type === "short" ? -1 : 1);
    pnlByAsset[t.asset] = (pnlByAsset[t.asset] || 0) + pct;
  });

  const emotionCounts: Record<string, number> = {};
  trades.forEach((t) =>
    t.emotions.forEach((e) => {
      emotionCounts[e] = (emotionCounts[e] || 0) + 1;
    })
  );
  const topEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0];

  const avgRrr = total > 0 ? (trades.reduce((s, t) => s + t.rrr, 0) / total).toFixed(2) : "—";

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-mono">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-emerald-400">TradeFlow</h1>
            <p className="text-zinc-500 text-xs">your edge, tracked</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-white">{winRate}%</div>
            <div className="text-xs text-zinc-500">win rate</div>
          </div>
        </div>

        <div className="flex gap-1 mb-6 bg-zinc-900 p-1 rounded-xl">
          {(["entry", "dashboard", "ai"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                view === v ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {v === "entry" ? "Log" : v === "dashboard" ? "Dashboard" : "AI Review"}
            </button>
          ))}
        </div>

        {view === "entry" && (
          <TradeEntryForm
            onSave={(trade) => {
              saveTrades([trade, ...trades]);
              setView("dashboard");
            }}
          />
        )}

        {view === "dashboard" && (
          <Dashboard
            trades={trades}
            onDelete={deleteTrade}
            pnlByAsset={pnlByAsset}
            topEmotion={topEmotion}
            avgRrr={avgRrr}
          />
        )}

        {view === "ai" && <AIReview trades={trades} topEmotion={topEmotion} />}
      </div>
    </div>
  );
}

function TradeEntryForm({ onSave }: { onSave: (t: Trade) => void }) {
  const [asset, setAsset] = useState("BTC/USD");
  const [type, setType] = useState<"long" | "short">("long");
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [size, setSize] = useState("");
  const [plan, setPlan] = useState("");
  const [mistake, setMistake] = useState("");
  const [emotions, setEmotions] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const emotionOptions = ["FOMO", "Overconfident", "Impatient", "Anxious", "Revenge trade", "No plan", "Disciplined"];

  function toggleEmotion(e: string) {
    setEmotions((prev) =>
      prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]
    );
  }

  function handleSave() {
    if (!entry || !exit) return;
    setSaving(true);
    const entryNum = parseFloat(entry);
    const exitNum = parseFloat(exit);
    const pnlPct = ((exitNum - entryNum) / entryNum) * 100 * (type === "short" ? -1 : 1);
    const rrr =
      pnlPct > 0
        ? +(+pnlPct / 1).toFixed(2)
        : pnlPct < 0
        ? +(-1 / pnlPct).toFixed(2)
        : 0;
    const direction: Trade["direction"] =
      pnlPct > 0 ? "win" : pnlPct < 0 ? "loss" : "breakeven";

    const trade: Trade = {
      id: generateId(),
      asset,
      type,
      entryPrice: entryNum,
      exitPrice: exitNum,
      size: parseFloat(size) || 1,
      direction,
      rrr,
      emotions,
      plan,
      mistake,
      timestamp: Date.now(),
    };

    setTimeout(() => {
      onSave(trade);
      setSaving(false);
    }, 300);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Asset</label>
          <select
            value={asset}
            onChange={(e) => setAsset(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
          >
            {[
              "BTC/USD", "ETH/USD", "EUR/USD", "GBP/USD", "NAS100",
              "SPX500", "GOLD", "SOL/USD", "XAU/USD",
            ].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Direction</label>
          <div className="flex gap-1">
            {(["long", "short"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setType(d)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                  type === d
                    ? d === "long"
                      ? "bg-emerald-900 border-emerald-600 text-emerald-300"
                      : "bg-red-900 border-red-600 text-red-300"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400"
                }`}
              >
                {d === "long" ? "▲ Long" : "▼ Short"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Entry Price</label>
          <input
            type="number"
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            placeholder="0.00"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Exit Price</label>
          <input
            type="number"
            value={exit}
            onChange={(e) => setExit(e.target.value)}
            placeholder="0.00"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Position Size</label>
        <input
          type="number"
          value={size}
          onChange={(e) => setSize(e.target.value)}
          placeholder="1.0 lots / units"
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600"
        />
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Emotions during trade</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {emotionOptions.map((e) => (
            <button
              key={e}
              onClick={() => toggleEmotion(e)}
              className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                emotions.includes(e)
                  ? "bg-amber-600 border-amber-500 text-amber-100"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Plan (brief)</label>
        <textarea
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          placeholder="e.g. Breakout above 50 EMA, 2:1 RRR target..."
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600 resize-none h-16"
        />
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">What went wrong?</label>
        <textarea
          value={mistake}
          onChange={(e) => setMistake(e.target.value)}
          placeholder="e.g. Moved SL too early, added to losing position..."
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600 resize-none h-16"
        />
      </div>

      <button
        onClick={handleSave}
        disabled={saving || !entry || !exit}
        className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
          saving || !entry || !exit
            ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
            : "bg-emerald-600 hover:bg-emerald-500 text-white"
        }`}
      >
        {saving ? "Saving..." : "Save Trade"}
      </button>
    </div>
  );
}

function Dashboard({
  trades,
  onDelete,
  pnlByAsset,
  topEmotion,
  avgRrr,
}: {
  trades: Trade[];
  onDelete: (id: string) => void;
  pnlByAsset: Record<string, number>;
  topEmotion: [string, number] | undefined;
  avgRrr: string;
}) {
  if (trades.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4">📊</div>
        <h2 className="text-xl font-bold text-zinc-300 mb-2">No trades yet</h2>
        <p className="text-zinc-600 text-sm">
          Log your first trade to see your edge here.
        </p>
      </div>
    );
  }

  const wins = trades.filter((t) => t.direction === "win").length;
  const losses = trades.filter((t) => t.direction === "loss").length;
  const total = trades.length;
  const winRate = +((wins / total) * 100).toFixed(1);
  const bestTrade = trades.reduce((best, t) => (t.rrr > best.rrr ? t : best), trades[0]);
  const worstTrade = trades.reduce((worst, t) => (t.rrr < worst.rrr ? t : worst), trades[0]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Win Rate</div>
          <div className={`text-2xl font-bold ${winRate >= 50 ? "text-emerald-400" : "text-red-400"}`}>
            {winRate}%
          </div>
          <div className="text-xs text-zinc-500 mt-1">
            {wins}W / {losses}L
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Avg R:R</div>
          <div className={`text-2xl font-bold ${+avgRrr >= 1 ? "text-emerald-400" : "text-amber-400"}`}>
            {avgRrr}
          </div>
          <div className="text-xs text-zinc-500 mt-1">risk : reward</div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">
          Top Emotion Dragging You Down
        </h3>
        {topEmotion ? (
          <div className="flex items-center gap-3">
            <span className="text-2xl">🧠</span>
            <div>
              <div className="font-bold text-amber-400">{topEmotion[0]}</div>
              <div className="text-xs text-zinc-500">{topEmotion[1]} trades tagged</div>
            </div>
          </div>
        ) : (
          <p className="text-zinc-500 text-sm">Log emotions to see patterns</p>
        )}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">
          P&L by Asset
        </h3>
        <div className="space-y-2">
          {Object.entries(pnlByAsset)
            .sort(([, a], [, b]) => b - a)
            .map(([asset, pnl]) => (
              <div key={asset} className="flex justify-between items-center">
                <span className="text-sm font-medium">{asset}</span>
                <span className={`text-sm font-bold ${pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {pnl >= 0 ? "+" : ""}
                  {pnl.toFixed(2)}%
                </span>
              </div>
            ))}
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">
          Recent Trades
        </h3>
        <div className="space-y-2">
          {trades.slice(0, 10).map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs px-2 py-0.5 rounded font-bold ${
                    t.type === "long"
                      ? "bg-emerald-900 text-emerald-300"
                      : "bg-red-900 text-red-300"
                  }`}
                >
                  {t.type.toUpperCase()}
                </span>
                <span className="text-sm text-zinc-300">{t.asset}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div
                    className={`text-sm font-bold ${
                      t.direction === "win"
                        ? "text-emerald-400"
                        : t.direction === "loss"
                        ? "text-red-400"
                        : "text-zinc-400"
                    }`}
                  >
                    {t.direction === "win" ? "+" : ""}
                    {t.rrr.toFixed(2)} R
                  </div>
                  <div className="text-xs text-zinc-500">{formatDate(t.timestamp)}</div>
                </div>
                <button
                  onClick={() => onDelete(t.id)}
                  className="text-zinc-600 hover:text-red-400 text-xs px-2 py-1 rounded border border-zinc-800 hover:border-red-600 transition-all"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Best Trade</div>
          <div className="text-sm font-bold text-emerald-400">{bestTrade.asset}</div>
          <div className="text-xs text-zinc-500">+{bestTrade.rrr.toFixed(2)} R</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Worst Trade</div>
          <div className="text-sm font-bold text-red-400">{worstTrade.asset}</div>
          <div className="text-xs text-zinc-500">{worstTrade.rrr.toFixed(2)} R</div>
        </div>
      </div>
    </div>
  );
}

function AIReview({ trades, topEmotion }: { trades: Trade[]; topEmotion: [string, number] | undefined }) {
  const [review, setReview] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function generateReview() {
    if (trades.length === 0) return;
    setLoading(true);

    const tradeSummary = trades.slice(0, 20).map((t) => ({
      asset: t.asset,
      type: t.type,
      direction: t.direction,
      rrr: t.rrr,
      emotions: t.emotions,
      mistake: t.mistake,
    }));

    try {
      const response = await fetch("https://api.zo.computer/zo/ask", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.ZO_CLIENT_IDENTITY_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          input: `You are an expert trading psychologist and coach. Analyze these trades and give sharp, actionable insights. Focus on patterns, behavioral mistakes, and specific fixes. Be direct and blunt — no fluff.

Trades (most recent first):
${JSON.stringify(tradeSummary, null, 2)}

Respond with:
1. Your top 3 observations about this trader's patterns
2. The #1 behavioral issue and how to fix it this week
3. One counterintuitive insight most traders miss

Keep it under 300 words. Be specific, not generic.`,
          model_name: "vercel:minimax/minimax-m2.7",
        }),
      });

      const data = await response.json();
      setReview(data.output || "Could not generate review. Try again.");
    } catch {
      setReview("Error generating review. Check your connection.");
    }

    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-zinc-300">AI Pattern Analysis</h3>
          <div className="text-xs text-zinc-600">{trades.length} trades loaded</div>
        </div>

        {topEmotion && (
          <div className="mb-3 p-3 bg-amber-950 border border-amber-800 rounded-lg">
            <span className="text-xs text-amber-400 uppercase tracking-wider">
              Detected Pattern —
            </span>
            <span className="text-sm text-amber-300 font-bold">{topEmotion[0]}</span>
            <span className="text-xs text-amber-500"> in {topEmotion[1]} trades</span>
          </div>
        )}

        {review ? (
          <div className="space-y-3">
            {review.split("\n").filter(Boolean).map((para, i) => (
              <p key={i} className="text-sm text-zinc-300 leading-relaxed">
                {para}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-zinc-500 text-sm">
            No review yet. Generate one based on your logged trades.
          </p>
        )}
      </div>

      <button
        onClick={generateReview}
        disabled={loading || trades.length === 0}
        className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
          loading || trades.length === 0
            ? "bg-zinc-800 text-zinc-600 cursor-not-allowed"
            : "bg-amber-600 hover:bg-amber-500 text-white"
        }`}
      >
        {loading ? "Analyzing your patterns..." : "Generate AI Review"}
      </button>
    </div>
  );
}