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
  tag: string;
  timestamp: number;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
}

function formatFullDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
}

function getWeekNumber(d: Date) {
  const oneJan = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - oneJan.getTime()) / 86400000 + oneJan.getDay()) / 7);
}

export default function TradingJournal() {
  const [view, setView] = useState<"entry" | "dashboard" | "ai" | "history">("entry");
  const [quickMode, setQuickMode] = useState(false);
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

  function exportData() {
    const data = JSON.stringify(trades, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tradeflow-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string) as Trade[];
        if (Array.isArray(imported)) {
          saveTrades([...imported, ...trades]);
        }
      } catch {
        alert("Invalid file format");
      }
    };
    reader.readAsText(file);
  }

  const wins = trades.filter((t) => t.direction === "win").length;
  const losses = trades.filter((t) => t.direction === "loss").length;
  const total = trades.length;
  const winRate = total > 0 ? ((wins / total) * 100).toFixed(1) : "—";
  const avgRrr = total > 0 ? (trades.reduce((s, t) => s + t.rrr, 0) / total).toFixed(2) : "—";

  const pnlByAsset: Record<string, number> = {};
  trades.forEach((t) => {
    const pct = ((t.exitPrice - t.entryPrice) / t.entryPrice) * 100 * (t.type === "short" ? -1 : 1);
    pnlByAsset[t.asset] = (pnlByAsset[t.asset] || 0) + pct;
  });

  const emotionCounts: Record<string, number> = {};
  const emotionWins: Record<string, number> = {};
  const emotionLosses: Record<string, number> = {};
  trades.forEach((t) =>
    t.emotions.forEach((e) => {
      emotionCounts[e] = (emotionCounts[e] || 0) + 1;
      if (t.direction === "win") emotionWins[e] = (emotionWins[e] || 0) + 1;
      if (t.direction === "loss") emotionLosses[e] = (emotionLosses[e] || 0) + 1;
    })
  );
  const topEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0];

  function getStreaks() {
    let maxWinStreak = 0, maxLossStreak = 0, curWin = 0, curLoss = 0;
    trades.slice().reverse().forEach((t) => {
      if (t.direction === "win") { curWin++; curLoss = 0; maxWinStreak = Math.max(maxWinStreak, curWin); }
      else if (t.direction === "loss") { curLoss++; curWin = 0; maxLossStreak = Math.max(maxLossStreak, curLoss); }
    });
    return { maxWinStreak, maxLossStreak };
  }

  const { maxWinStreak, maxLossStreak } = getStreaks();

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-mono">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-emerald-400">TradeFlow</h1>
            <p className="text-zinc-500 text-xs">your edge, tracked</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={exportData} className="text-zinc-500 hover:text-white text-xs border border-zinc-800 px-2 py-1 rounded transition-all" title="Export data">
              ↗
            </button>
            <label className="text-zinc-500 hover:text-white text-xs border border-zinc-800 px-2 py-1 rounded cursor-pointer transition-all" title="Import data">
              ↙
              <input type="file" accept=".json" className="hidden" onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
            </label>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">{winRate}%</div>
              <div className="text-xs text-zinc-500">win rate</div>
            </div>
          </div>
        </div>

        <div className="flex gap-1 mb-4 bg-zinc-900 p-1 rounded-xl">
          {(["entry", "dashboard", "ai", "history"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${view === v ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"}`}>
              {v === "entry" ? "Log" : v === "dashboard" ? "Dashboard" : v === "ai" ? "AI Review" : "History"}
            </button>
          ))}
        </div>

        {view === "entry" && (
          <TradeEntryForm
            quickMode={quickMode}
            onToggleQuick={() => setQuickMode(!quickMode)}
            lastAsset={trades[0]?.asset}
            onSave={(trade) => { saveTrades([trade, ...trades]); setView("dashboard"); }}
          />
        )}

        {view === "dashboard" && (
          <Dashboard trades={trades} onDelete={deleteTrade} pnlByAsset={pnlByAsset} topEmotion={topEmotion} avgRrr={avgRrr} maxWinStreak={maxWinStreak} maxLossStreak={maxLossStreak} emotionCounts={emotionCounts} emotionWins={emotionWins} emotionLosses={emotionLosses} />
        )}

        {view === "ai" && <AIReview trades={trades} topEmotion={topEmotion} />}

        {view === "history" && (
          <History trades={trades} onDelete={deleteTrade} />
        )}
      </div>
    </div>
  );
}

function TradeEntryForm({ quickMode, onToggleQuick, lastAsset, onSave }: { quickMode: boolean; onToggleQuick: () => void; lastAsset?: string; onSave: (t: Trade) => void }) {
  const [asset, setAsset] = useState(lastAsset || "BTC/USD");
  const [type, setType] = useState<"long" | "short">("long");
  const [entry, setEntry] = useState("");
  const [exit, setExit] = useState("");
  const [size, setSize] = useState("");
  const [plan, setPlan] = useState("");
  const [mistake, setMistake] = useState("");
  const [emotions, setEmotions] = useState<string[]>([]);
  const [tag, setTag] = useState("scalp");
  const [saving, setSaving] = useState(false);

  const emotionOptions = ["FOMO", "Overconfident", "Impatient", "Anxious", "revenge trade", "no plan", "disciplined", "calm", "focused"];
  const tagOptions = ["scalp", "swing", "breakout", "mean reversion", "news", "fundamentals"];

  function toggleEmotion(e: string) {
    setEmotions((prev) => prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]);
  }

  function handleSave() {
    if (!entry || !exit) return;
    setSaving(true);
    const entryNum = parseFloat(entry);
    const exitNum = parseFloat(exit);
    const pnlPct = ((exitNum - entryNum) / entryNum) * 100 * (type === "short" ? -1 : 1);
    const rrr = pnlPct > 0 ? +(pnlPct / 1).toFixed(2) : pnlPct < 0 ? +(-1 / pnlPct).toFixed(2) : 0;
    const direction: Trade["direction"] = pnlPct > 0 ? "win" : pnlPct < 0 ? "loss" : "breakeven";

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
      tag,
      timestamp: Date.now(),
    };

    setTimeout(() => { onSave(trade); setSaving(false); }, 300);
  }

  if (quickMode) {
    return (
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs text-zinc-400">Quick Add</span>
          <button onClick={onToggleQuick} className="text-xs text-emerald-400 hover:text-emerald-300">Full form →</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Asset</label>
            <select value={asset} onChange={(e) => setAsset(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600">
              {["BTC/USD", "ETH/USD", "EUR/USD", "GBP/USD", "NAS100", "SPX500", "GOLD", "SOL/USD", "XAU/USD"].map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Direction</label>
            <div className="flex gap-1">
              {(["long", "short"] as const).map((d) => (
                <button key={d} onClick={() => setType(d)} className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${type === d ? (d === "long" ? "bg-emerald-900 border-emerald-600 text-emerald-300" : "bg-red-900 border-red-600 text-red-300") : "bg-zinc-900 border-zinc-800 text-zinc-400"}`}>
                  {d === "long" ? "▲" : "▼"}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Entry</label>
            <input type="number" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.00" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Exit</label>
            <input type="number" value={exit} onChange={(e) => setExit(e.target.value)} placeholder="0.00" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {emotionOptions.slice(0, 5).map((e) => (
            <button key={e} onClick={() => toggleEmotion(e)} className={`px-2 py-1 rounded-full text-xs border transition-all ${emotions.includes(e) ? "bg-amber-600 border-amber-500 text-amber-100" : "bg-zinc-900 border-zinc-800 text-zinc-400"}`}>{e}</button>
          ))}
        </div>
        <button onClick={handleSave} disabled={saving || !entry || !exit} className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${saving || !entry || !exit ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-500 text-white"}`}>
          {saving ? "Saving..." : "Save Trade"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="text-xs text-zinc-400">Full Entry</span>
        <button onClick={onToggleQuick} className="text-xs text-emerald-400 hover:text-emerald-300">← Quick mode</button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Asset</label>
          <select value={asset} onChange={(e) => setAsset(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600">
            {["BTC/USD", "ETH/USD", "EUR/USD", "GBP/USD", "NAS100", "SPX500", "GOLD", "SOL/USD", "XAU/USD"].map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Strategy Tag</label>
          <select value={tag} onChange={(e) => setTag(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600">
            {tagOptions.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Direction</label>
          <div className="flex gap-1">
            {(["long", "short"] as const).map((d) => (
              <button key={d} onClick={() => setType(d)} className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${type === d ? (d === "long" ? "bg-emerald-900 border-emerald-600 text-emerald-300" : "bg-red-900 border-red-600 text-red-300") : "bg-zinc-900 border-zinc-800 text-zinc-400"}`}>
                {d === "long" ? "▲ Long" : "▼ Short"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Position Size</label>
          <input type="number" value={size} onChange={(e) => setSize(e.target.value)} placeholder="1.0" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Entry Price</label>
          <input type="number" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="0.00" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Exit Price</label>
          <input type="number" value={exit} onChange={(e) => setExit(e.target.value)} placeholder="0.00" className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600" />
        </div>
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Emotions during trade</label>
        <div className="flex flex-wrap gap-2 mt-1">
          {emotionOptions.map((e) => (
            <button key={e} onClick={() => toggleEmotion(e)} className={`px-3 py-1.5 rounded-full text-xs border transition-all ${emotions.includes(e) ? "bg-amber-600 border-amber-500 text-amber-100" : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"}`}>
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">Plan (brief)</label>
        <textarea value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="e.g. Breakout above 50 EMA, 2:1 target..." className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600 resize-none h-14" />
      </div>

      <div>
        <label className="block text-xs text-zinc-400 mb-1">What went wrong?</label>
        <textarea value={mistake} onChange={(e) => setMistake(e.target.value)} placeholder="e.g. Moved SL too early, ignored news..." className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-emerald-600 resize-none h-14" />
      </div>

      <button onClick={handleSave} disabled={saving || !entry || !exit} className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${saving || !entry || !exit ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-500 text-white"}`}>
        {saving ? "Saving..." : "Save Trade"}
      </button>
    </div>
  );
}

function EmotionHeatmap({ emotionCounts, emotionWins, emotionLosses }: { emotionCounts: Record<string, number>; emotionWins: Record<string, number>; emotionLosses: Record<string, number> }) {
  const entries = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return <p className="text-zinc-600 text-sm py-4">Log trades with emotions to see your heatmap</p>;

  return (
    <div className="space-y-2">
      {entries.map(([emotion, count]) => {
        const wins = emotionWins[emotion] || 0;
        const losses = emotionLosses[emotion] || 0;
        const winRate = count > 0 ? ((wins / count) * 100).toFixed(0) : "—";
        const intensity = Math.min(count / 5, 1);
        const bgColor = losses > wins ? `rgba(239,68,68,${0.2 + intensity * 0.3})` : `rgba(34,197,94,${0.2 + intensity * 0.3})`;
        return (
          <div key={emotion} className="rounded-lg p-3 border border-zinc-800" style={{ backgroundColor: bgColor }}>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">{emotion}</span>
              <span className="text-xs text-zinc-400">{count}x</span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="text-xs text-emerald-400">W: {wins}</div>
              <div className="text-xs text-red-400">L: {losses}</div>
              <div className="text-xs text-zinc-400 ml-auto">Win%: {winRate}%</div>
            </div>
            <div className="mt-2 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${losses > wins ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${winRate}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StreakDisplay({ maxWinStreak, maxLossStreak }: { maxWinStreak: number; maxLossStreak: number }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
        <div className="text-3xl mb-1">🔥</div>
        <div className="text-2xl font-bold text-emerald-400">{maxWinStreak}</div>
        <div className="text-xs text-zinc-500">best win streak</div>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
        <div className="text-3xl mb-1">❄️</div>
        <div className="text-2xl font-bold text-red-400">{maxLossStreak}</div>
        <div className="text-xs text-zinc-500">worst loss streak</div>
      </div>
    </div>
  );
}

function Dashboard({ trades, onDelete, pnlByAsset, topEmotion, avgRrr, maxWinStreak, maxLossStreak, emotionCounts, emotionWins, emotionLosses }: {
  trades: Trade[]; onDelete: (id: string) => void; pnlByAsset: Record<string, number>; topEmotion: [string, number] | undefined; avgRrr: string;
  maxWinStreak: number; maxLossStreak: number; emotionCounts: Record<string, number>; emotionWins: Record<string, number>; emotionLosses: Record<string, number>;
}) {
  if (trades.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-5xl mb-4">📊</div>
        <h2 className="text-xl font-bold text-zinc-300 mb-2">No trades yet</h2>
        <p className="text-zinc-600 text-sm">Log your first trade to see your edge here.</p>
      </div>
    );
  }

  const wins = trades.filter((t) => t.direction === "win").length;
  const losses = trades.filter((t) => t.direction === "loss").length;
  const total = trades.length;
  const winRate = +((wins / total) * 100).toFixed(1);
  const bestTrade = trades.reduce((best, t) => (t.rrr > best.rrr ? t : best), trades[0]);
  const worstTrade = trades.reduce((worst, t) => (t.rrr < worst.rrr ? t : worst), trades[0]);

  const tagCounts: Record<string, { total: number; wins: number }> = {};
  trades.forEach((t) => {
    if (!tagCounts[t.tag]) tagCounts[t.tag] = { total: 0, wins: 0 };
    tagCounts[t.tag].total++;
    if (t.direction === "win") tagCounts[t.tag].wins++;
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Win Rate</div>
          <div className={`text-2xl font-bold ${winRate >= 50 ? "text-emerald-400" : "text-red-400"}`}>{winRate}%</div>
          <div className="text-xs text-zinc-500 mt-1">{wins}W / {losses}L</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Avg R:R</div>
          <div className={`text-2xl font-bold ${+avgRrr >= 1 ? "text-emerald-400" : "text-amber-400"}`}>{avgRrr}</div>
          <div className="text-xs text-zinc-500 mt-1">risk : reward</div>
        </div>
      </div>

      <StreakDisplay maxWinStreak={maxWinStreak} maxLossStreak={maxLossStreak} />

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">Emotion Heatmap</h3>
        <EmotionHeatmap emotionCounts={emotionCounts} emotionWins={emotionWins} emotionLosses={emotionLosses} />
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">Strategy Performance</h3>
        <div className="space-y-2">
          {Object.entries(tagCounts).sort((a, b) => b[1].total - a[1].total).map(([tag, data]) => {
            const rate = +((data.wins / data.total) * 100).toFixed(0);
            return (
              <div key={tag} className="flex justify-between items-center">
                <span className="text-sm font-medium capitalize">{tag}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">{data.total}x</span>
                  <span className={`text-sm font-bold ${rate >= 50 ? "text-emerald-400" : "text-red-400"}`}>{rate}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <h3 className="text-xs text-zinc-400 mb-3 uppercase tracking-wider">P&L by Asset</h3>
        <div className="space-y-2">
          {Object.entries(pnlByAsset).sort(([, a], [, b]) => b - a).map(([asset, pnl]) => (
            <div key={asset} className="flex justify-between items-center">
              <span className="text-sm font-medium">{asset}</span>
              <span className={`text-sm font-bold ${pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>{pnl >= 0 ? "+" : ""}{pnl.toFixed(2)}%</span>
            </div>
          ))}
        </div>
      </div>

      {topEmotion && (
        <div className="bg-amber-950 border border-amber-800 rounded-xl p-4">
          <div className="text-xs text-amber-400 uppercase tracking-wider mb-1">Top Emotion Dragging You Down</div>
          <div className="flex items-center gap-3">
            <span className="text-2xl">🧠</span>
            <div>
              <div className="font-bold text-amber-300">{topEmotion[0]}</div>
              <div className="text-xs text-amber-600">{topEmotion[1]} trades tagged</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Best Trade</div>
          <div className="text-sm font-bold text-emerald-400">{bestTrade.asset}</div>
          <div className="text-xs text-zinc-500">+{bestTrade.rrr.toFixed(2)} R · {formatFullDate(bestTrade.timestamp)}</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
          <div className="text-xs text-zinc-400 mb-1">Worst Trade</div>
          <div className="text-sm font-bold text-red-400">{worstTrade.asset}</div>
          <div className="text-xs text-zinc-500">{worstTrade.rrr.toFixed(2)} R · {formatFullDate(worstTrade.timestamp)}</div>
        </div>
      </div>
    </div>
  );
}

function History({ trades, onDelete }: { trades: Trade[]; onDelete: (id: string) => void }) {
  const [filter, setFilter] = useState<"all" | "win" | "loss">("all");

  const filtered = filter === "all" ? trades : trades.filter((t) => t.direction === filter);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["all", "win", "loss"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${filter === f ? "bg-emerald-700 text-white" : "bg-zinc-900 text-zinc-400 border border-zinc-800"}`}>
            {f === "all" ? `All (${trades.length})` : f === "win" ? `Wins (${trades.filter(t => t.direction === "win").length})` : `Losses (${trades.filter(t => t.direction === "loss").length})`}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((t) => (
          <div key={t.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded font-bold ${t.type === "long" ? "bg-emerald-900 text-emerald-300" : "bg-red-900 text-red-300"}`}>{t.type.toUpperCase()}</span>
                <span className="text-sm text-zinc-200 font-medium">{t.asset}</span>
                <span className="text-xs text-zinc-600 capitalize">· {t.tag}</span>
              </div>
              <button onClick={() => onDelete(t.id)} className="text-zinc-600 hover:text-red-400 text-xs">✕</button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs text-zinc-400 mb-2">
              <div>Entry: <span className="text-white">{t.entryPrice}</span></div>
              <div>Exit: <span className="text-white">{t.exitPrice}</span></div>
              <div>RRR: <span className={`font-bold ${t.rrr >= 0 ? "text-emerald-400" : "text-red-400"}`}>{t.rrr >= 0 ? "+" : ""}{t.rrr.toFixed(2)}</span></div>
            </div>
            {t.emotions.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {t.emotions.map((e) => <span key={e} className="text-xs px-2 py-0.5 rounded-full bg-amber-900 text-amber-300">{e}</span>)}
              </div>
            )}
            {t.mistake && <p className="text-xs text-zinc-500 italic">✗ {t.mistake}</p>}
            <div className="text-xs text-zinc-600 mt-2">{formatFullDate(t.timestamp)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AIReview({ trades, topEmotion }: { trades: Trade[]; topEmotion: [string, number] | undefined }) {
  const [review, setReview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState<string>("");

  async function generateReview() {
    if (trades.length === 0) return;
    setLoading(true);

    const tradeSummary = trades.slice(0, 20).map((t) => ({
      asset: t.asset, type: t.type, direction: t.direction, rrr: t.rrr, emotions: t.emotions, mistake: t.mistake, tag: t.tag,
    }));

    try {
      const response = await fetch("https://api.zo.computer/zo/ask", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.ZO_CLIENT_IDENTITY_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          input: `You are a trading psychologist and coach. Analyze these trades and give sharp, actionable insights. Be direct and blunt — no fluff.

Trades (most recent first):
${JSON.stringify(tradeSummary, null, 2)}

Respond with:
1. Top 3 patterns you see in this trader's behavior
2. The #1 behavioral issue and how to fix it this week
3. One counterintuitive insight most traders miss

Keep it under 300 words. Be specific.`,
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

  async function generateWeekly() {
    if (trades.length === 0) return;
    setLoading(true);

    const now = Date.now();
    const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const weeklyTrades = trades.filter((t) => t.timestamp >= oneWeekAgo);

    try {
      const response = await fetch("https://api.zo.computer/zo/ask", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.ZO_CLIENT_IDENTITY_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          input: `You are a trading coach. It's Monday morning. Generate a weekly performance report from these trades. Format it as a motivational but honest briefing.

Trades from the past week:
${JSON.stringify(weeklyTrades, null, 2)}

Format:
**Weekly Scorecard** — win rate, total R:R, best/worst trade
**What went well** — 2 specific observations
**What to fix this week** — 1-2 concrete actions
**This week's mindset cue** — one sentence to carry into the week

Keep it under 250 words. Be direct. End on forward momentum.`,
          model_name: "vercel:minimax/minimax-m2.7",
        }),
      });
      const data = await response.json();
      setWeeklyReport(data.output || "Could not generate weekly report.");
    } catch {
      setWeeklyReport("Error generating report.");
    }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-zinc-300">AI Pattern Analysis</h3>
          <span className="text-xs text-zinc-600">{trades.length} trades</span>
        </div>
        {topEmotion && (
          <div className="mb-3 p-3 bg-amber-950 border border-amber-800 rounded-lg">
            <span className="text-xs text-amber-400 uppercase">Detected — </span>
            <span className="text-sm text-amber-300 font-bold">{topEmotion[0]}</span>
            <span className="text-xs text-amber-500"> in {topEmotion[1]} trades</span>
          </div>
        )}
        {review ? (
          <div className="space-y-3">{review.split("\n").filter(Boolean).map((para, i) => (
            <p key={i} className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{para}</p>
          ))}</div>
        ) : (
          <p className="text-zinc-500 text-sm">Generate a review based on your logged trades.</p>
        )}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-zinc-300">📅 Weekly Report</h3>
          <span className="text-xs text-zinc-600">Monday briefing</span>
        </div>
        {weeklyReport ? (
          <div className="space-y-2">{weeklyReport.split("\n").filter(Boolean).map((line, i) => (
            <p key={i} className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{line}</p>
          ))}</div>
        ) : (
          <p className="text-zinc-500 text-sm">Generate your Monday morning weekly briefing.</p>
        )}
      </div>

      <button onClick={generateReview} disabled={loading || trades.length === 0} className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${loading || trades.length === 0 ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" : "bg-amber-600 hover:bg-amber-500 text-white"}`}>
        {loading ? "Analyzing..." : "Generate AI Review"}
      </button>
      <button onClick={generateWeekly} disabled={loading || trades.length === 0} className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${loading || trades.length === 0 ? "bg-zinc-800 text-zinc-600 cursor-not-allowed" : "bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700"}`}>
        {loading ? "Generating..." : "📅 Get Weekly Report"}
      </button>
    </div>
  );
}