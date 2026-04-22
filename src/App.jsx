import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  Activity,
  Flame,
  Snowflake,
  Shield,
  Landmark,
  Search,
  Zap,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Radio,
} from "lucide-react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
} from "recharts";

/* ------------------------------------------------------------------
   DESIGN TOKENS — inspired by Keitoto's Fitness Tracker palette,
   adapted for a crypto day-trading dashboard.
   ------------------------------------------------------------------ */
const THEME = {
  bg: "#F1F0F2",
  card: "#FFFFFF",
  ink: "#251C6D",      // deep indigo — primary text
  inkSoft: "#5C5D97",  // muted indigo
  mist: "#8B97B9",     // periwinkle
  haze: "#ACADC8",     // lighter periwinkle
  plum: "#3A2B49",
  coral: "#DE3E5F",    // accent / dump
  mint: "#16A07C",     // pump (green)
  sun: "#F5B544",      // warn
  chipBg: "#EEEBFE",
};

/* ------------------------------------------------------------------
   COIN UNIVERSE
   - SEC Digital Commodities (Mar 17, 2026 joint SEC/CFTC release)
   - ISO 20022 aligned coins
   - Plus a handful of high-volatility meme / small caps for P&D feed
   ------------------------------------------------------------------ */
const SEC_DIGITAL_COMMODITIES = [
  { sym: "BTC", name: "Bitcoin" },
  { sym: "ETH", name: "Ethereum" },
  { sym: "SOL", name: "Solana" },
  { sym: "XRP", name: "XRP" },
  { sym: "ADA", name: "Cardano" },
  { sym: "AVAX", name: "Avalanche" },
  { sym: "LINK", name: "Chainlink" },
  { sym: "DOT", name: "Polkadot" },
  { sym: "HBAR", name: "Hedera" },
  { sym: "XLM", name: "Stellar" },
  { sym: "LTC", name: "Litecoin" },
  { sym: "DOGE", name: "Dogecoin" },
  { sym: "SHIB", name: "Shiba Inu" },
  { sym: "XTZ", name: "Tezos" },
  { sym: "BCH", name: "Bitcoin Cash" },
  { sym: "APT", name: "Aptos" },
];

const ISO_20022_COINS = [
  { sym: "XRP", name: "XRP", note: "RMG member — Ripple" },
  { sym: "XLM", name: "Stellar Lumens", note: "Cross-border payments" },
  { sym: "XDC", name: "XDC Network", note: "Trade finance" },
  { sym: "ADA", name: "Cardano", note: "Enterprise-grade L1" },
  { sym: "ALGO", name: "Algorand", note: "Pure PoS" },
  { sym: "IOTA", name: "IOTA", note: "DAG ledger" },
  { sym: "HBAR", name: "Hedera", note: "Hashgraph council" },
  { sym: "QNT", name: "Quant", note: "Overledger interop" },
];

const MEMES_AND_MOVERS = [
  { sym: "SIREN", name: "Siren" },
  { sym: "RAVE", name: "Rave Coin" },
  { sym: "PEPE", name: "Pepe" },
  { sym: "WIF", name: "dogwifhat" },
  { sym: "BONK", name: "Bonk" },
  { sym: "FLOKI", name: "Floki" },
];

const SEED_PRICES = {
  BTC: 94200, ETH: 3420, SOL: 172, XRP: 2.41, ADA: 0.72, AVAX: 38.1,
  LINK: 18.7, DOT: 6.8, HBAR: 0.31, XLM: 0.38, LTC: 102, DOGE: 0.23,
  SHIB: 0.0000245, XTZ: 1.15, BCH: 428, APT: 9.2, XDC: 0.085,
  ALGO: 0.27, IOTA: 0.29, QNT: 112, SIREN: 0.0038, RAVE: 0.00021,
  PEPE: 0.0000118, WIF: 2.14, BONK: 0.0000298, FLOKI: 0.00015,
};

const ALL_COINS = Array.from(
  new Map(
    [...SEC_DIGITAL_COMMODITIES, ...ISO_20022_COINS, ...MEMES_AND_MOVERS].map(
      (c) => [c.sym, { ...c, price: SEED_PRICES[c.sym] ?? 1 }]
    )
  ).values()
);

/* ------------------------------------------------------------------
   MARKET SIMULATION
   Real production build would poll CoinGecko / CoinMarketCap / CryptoBubbles
   via a backend proxy (CORS + API key). This simulator mimics their
   output shape: { sym, price, c5m, c1h, c24h, vol24h, mcap, spark[] }
   ------------------------------------------------------------------ */
function useMarketFeed(ticking) {
  const [feed, setFeed] = useState(() =>
    ALL_COINS.map((c) => {
      const volatility =
        ["SIREN", "RAVE", "PEPE", "WIF", "BONK", "FLOKI", "SHIB"].includes(c.sym) ? 8 : 2;
      const spark = Array.from({ length: 60 }, (_, i) => ({
        t: i,
        v: c.price * (1 + (Math.sin(i / 6) + Math.random() - 0.5) * volatility * 0.003),
      }));
      return {
        ...c,
        volatility,
        c5m: (Math.random() - 0.5) * volatility,
        c1h: (Math.random() - 0.5) * volatility * 1.8,
        c24h: (Math.random() - 0.5) * volatility * 3,
        vol24h: Math.random() * 800_000_000 + 5_000_000,
        mcap: c.price * (Math.random() * 50_000_000 + 5_000_000),
        spark,
        lastTick: 0,
      };
    })
  );

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => {
      setFeed((prev) =>
        prev.map((c) => {
          // Occasional "pump events" on meme coins
          const pumpRoll = Math.random();
          let tick = (Math.random() - 0.5) * c.volatility * 0.4;
          if (c.volatility > 5 && pumpRoll > 0.985) tick += Math.random() * 6;   // pump
          if (c.volatility > 5 && pumpRoll < 0.015) tick -= Math.random() * 6;   // dump

          const newPrice = Math.max(c.price * (1 + tick / 100), 0.00000001);
          const newSpark = [
            ...c.spark.slice(1),
            { t: c.spark[c.spark.length - 1].t + 1, v: newPrice },
          ];
          // EMA-ish update for rolling windows
          const c5m = c.c5m * 0.92 + tick * 0.9;
          const c1h = c.c1h * 0.985 + tick * 0.25;
          const c24h = c.c24h * 0.997 + tick * 0.08;

          return {
            ...c,
            price: newPrice,
            spark: newSpark,
            c5m,
            c1h,
            c24h,
            lastTick: tick,
          };
        })
      );
    }, 1500);
    return () => clearInterval(id);
  }, [ticking]);

  return feed;
}

/* ------------------------------------------------------------------
   ALERT ENGINE — detects pumps/dumps by threshold on selected window
   ------------------------------------------------------------------ */
const THRESHOLDS = { pump: 5, dump: -5 }; // % over selected window

function classify(change) {
  if (change >= THRESHOLDS.pump) return "pump";
  if (change <= THRESHOLDS.dump) return "dump";
  return "flat";
}

/* ------------------------------------------------------------------
   AUDIO — synthetic alert tones via WebAudio (no external assets)
   ------------------------------------------------------------------ */
function useAlertSound(enabled) {
  const ctxRef = useRef(null);
  function ensureCtx() {
    if (!ctxRef.current) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctxRef.current = new AC();
    }
    return ctxRef.current;
  }
  function beep(kind) {
    if (!enabled) return;
    try {
      const ctx = ensureCtx();
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      if (kind === "pump") {
        o.frequency.setValueAtTime(660, now);
        o.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
      } else {
        o.frequency.setValueAtTime(440, now);
        o.frequency.exponentialRampToValueAtTime(180, now + 0.35);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      o.start(now);
      o.stop(now + 0.45);
    } catch (e) {
      // ignore
    }
  }
  return beep;
}

/* ------------------------------------------------------------------
   UTILS
   ------------------------------------------------------------------ */
const fmt = (n, d = 2) =>
  n >= 1000
    ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
    : n >= 1
    ? n.toFixed(d)
    : n.toFixed(6);

const fmtPct = (n) => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
const fmtMoney = (n) =>
  n >= 1e9 ? "$" + (n / 1e9).toFixed(2) + "B" :
  n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" :
  n >= 1e3 ? "$" + (n / 1e3).toFixed(1) + "K" :
  "$" + n.toFixed(2);

/* ------------------------------------------------------------------
   REUSABLE ATOMS
   ------------------------------------------------------------------ */
function CoinGlyph({ sym, size = 36 }) {
  // deterministic pastel from symbol
  const hash = [...sym].reduce((a, c) => a + c.charCodeAt(0), 0);
  const hue = (hash * 47) % 360;
  const bg = `hsl(${hue} 55% 88%)`;
  const fg = `hsl(${hue} 45% 28%)`;
  return (
    <div
      style={{
        width: size, height: size, borderRadius: size / 2,
        background: bg, color: fg,
        display: "grid", placeItems: "center",
        fontWeight: 700, fontSize: size * 0.36,
        letterSpacing: "-0.02em",
        flexShrink: 0,
      }}
    >
      {sym.slice(0, 3)}
    </div>
  );
}

function Pill({ children, tone = "ink", style }) {
  const tones = {
    ink: { bg: THEME.chipBg, fg: THEME.ink },
    pump: { bg: "#DCF5EC", fg: "#0E7A5C" },
    dump: { bg: "#FCE1E7", fg: THEME.coral },
    mist: { bg: "#E6EAF5", fg: THEME.inkSoft },
    sun: { bg: "#FFF2D9", fg: "#9A6A10" },
  };
  const t = tones[tone] || tones.ink;
  return (
    <span
      style={{
        background: t.bg, color: t.fg,
        padding: "4px 10px", borderRadius: 999,
        fontSize: 11, fontWeight: 600,
        letterSpacing: "0.02em",
        display: "inline-flex", alignItems: "center", gap: 6,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

function Card({ children, style, pad = 22 }) {
  return (
    <div
      style={{
        background: THEME.card,
        borderRadius: 24,
        padding: pad,
        boxShadow: "0 1px 2px rgba(37,28,109,0.04), 0 8px 24px rgba(37,28,109,0.06)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------
   MAIN APP
   ------------------------------------------------------------------ */
export default function CryptoPumpDumpDashboard() {
  const [ticking, setTicking] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [notifOn, setNotifOn] = useState(true);
  const [window, setWindow] = useState("c5m"); // c5m | c1h | c24h
  const [query, setQuery] = useState("");
  const [activeCoin, setActiveCoin] = useState("BTC");
  const [alerts, setAlerts] = useState([]); // {id, sym, kind, pct, t}
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const seenAlerts = useRef(new Map()); // sym -> lastKind to avoid dup spam

  const feed = useMarketFeed(ticking);
  const beep = useAlertSound(soundOn);

  /* ---- alert detector ---- */
  useEffect(() => {
    if (!feed.length) return;
    const newOnes = [];
    feed.forEach((c) => {
      const pct = c[window];
      const kind = classify(pct);
      if (kind === "flat") {
        seenAlerts.current.set(c.sym, "flat");
        return;
      }
      const prev = seenAlerts.current.get(c.sym);
      if (prev !== kind) {
        seenAlerts.current.set(c.sym, kind);
        newOnes.push({
          id: `${c.sym}-${Date.now()}-${Math.random()}`,
          sym: c.sym,
          name: c.name,
          kind,
          pct,
          price: c.price,
          t: new Date(),
          window,
        });
      }
    });
    if (newOnes.length) {
      // audio + toast for the strongest one
      const strongest = [...newOnes].sort(
        (a, b) => Math.abs(b.pct) - Math.abs(a.pct)
      )[0];
      beep(strongest.kind);
      if (notifOn) {
        setToast(strongest);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 4200);
      }
      setAlerts((prev) => [...newOnes, ...prev].slice(0, 40));
    }
  }, [feed, window, notifOn, beep]);

  /* ---- derived ---- */
  const topPumps = useMemo(
    () =>
      [...feed]
        .filter((c) => c[window] > 0)
        .sort((a, b) => b[window] - a[window])
        .slice(0, 6),
    [feed, window]
  );
  const topDumps = useMemo(
    () =>
      [...feed]
        .filter((c) => c[window] < 0)
        .sort((a, b) => a[window] - b[window])
        .slice(0, 6),
    [feed, window]
  );
  const activeData = feed.find((c) => c.sym === activeCoin) || feed[0];

  const filteredFeed = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return feed;
    return feed.filter(
      (c) => c.sym.includes(q) || c.name.toUpperCase().includes(q)
    );
  }, [feed, query]);

  const isoCoins = useMemo(
    () =>
      ISO_20022_COINS.map((meta) => ({
        ...meta,
        ...(feed.find((f) => f.sym === meta.sym) || {}),
      })),
    [feed]
  );
  const secCoins = useMemo(
    () =>
      SEC_DIGITAL_COMMODITIES.map((meta) => ({
        ...meta,
        ...(feed.find((f) => f.sym === meta.sym) || {}),
      })),
    [feed]
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: THEME.bg,
        fontFamily: "'Montserrat', sans-serif",
        color: THEME.ink,
        padding: "28px 32px 48px",
      }}
    >
      {/* font import */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .scrollx::-webkit-scrollbar { height: 6px; }
        .scrollx::-webkit-scrollbar-thumb { background: ${THEME.haze}; border-radius: 999px; }
        .scrolly::-webkit-scrollbar { width: 6px; }
        .scrolly::-webkit-scrollbar-thumb { background: ${THEME.haze}; border-radius: 999px; }
        @keyframes pulse-ring { 0% { box-shadow: 0 0 0 0 rgba(222,62,95,0.45); } 70% { box-shadow: 0 0 0 10px rgba(222,62,95,0); } 100% { box-shadow: 0 0 0 0 rgba(222,62,95,0); } }
        @keyframes pulse-mint { 0% { box-shadow: 0 0 0 0 rgba(22,160,124,0.45); } 70% { box-shadow: 0 0 0 10px rgba(22,160,124,0); } 100% { box-shadow: 0 0 0 0 rgba(22,160,124,0); } }
        @keyframes slideDown { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>

      {/* TOAST */}
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 24, right: 24,
            zIndex: 50,
            background: THEME.card,
            borderRadius: 18,
            padding: "14px 18px",
            minWidth: 280,
            boxShadow: "0 20px 40px rgba(37,28,109,0.18)",
            borderLeft: `4px solid ${toast.kind === "pump" ? THEME.mint : THEME.coral}`,
            animation: "slideDown 0.3s ease",
            display: "flex", alignItems: "center", gap: 14,
          }}
        >
          <div
            style={{
              width: 40, height: 40, borderRadius: 12,
              display: "grid", placeItems: "center",
              background: toast.kind === "pump" ? "#DCF5EC" : "#FCE1E7",
              color: toast.kind === "pump" ? THEME.mint : THEME.coral,
              animation: toast.kind === "pump" ? "pulse-mint 1.2s infinite" : "pulse-ring 1.2s infinite",
            }}
          >
            {toast.kind === "pump" ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>
              {toast.kind === "pump" ? "⚡ PUMP · BUY SIGNAL" : "🚨 DUMP · SELL SIGNAL"}
            </div>
            <div style={{ color: THEME.inkSoft, fontSize: 12, marginTop: 2 }}>
              {toast.sym} · {toast.name} · {fmtPct(toast.pct)} ({toast.window === "c5m" ? "5m" : toast.window === "c1h" ? "1h" : "24h"})
            </div>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 46, height: 46, borderRadius: 14,
              background: `linear-gradient(135deg, ${THEME.ink}, ${THEME.coral})`,
              display: "grid", placeItems: "center", color: "white",
            }}
          >
            <Activity size={22} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
              Surge<span style={{ color: THEME.coral }}>Scope</span>
            </div>
            <div style={{ fontSize: 11, color: THEME.inkSoft, fontWeight: 500 }}>
              Real-time pump &amp; dump tracker · CryptoBubbles · CoinGecko · CoinMarketCap
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex", alignItems: "center", gap: 8,
              background: THEME.card, borderRadius: 999,
              padding: "6px 14px 6px 10px",
            }}
          >
            <div
              style={{
                width: 8, height: 8, borderRadius: 999,
                background: ticking ? THEME.mint : THEME.haze,
                boxShadow: ticking ? `0 0 10px ${THEME.mint}` : "none",
              }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: THEME.inkSoft }}>
              {ticking ? "LIVE" : "PAUSED"}
            </span>
          </div>
          <IconBtn active={notifOn} onClick={() => setNotifOn(!notifOn)}
            title="Push notifications">
            {notifOn ? <BellRing size={16} /> : <Bell size={16} />}
          </IconBtn>
          <IconBtn active={soundOn} onClick={() => setSoundOn(!soundOn)}
            title="Alarm sound">
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </IconBtn>
          <IconBtn active={ticking} onClick={() => setTicking(!ticking)}
            title="Market feed">
            <Radio size={16} />
          </IconBtn>
        </div>
      </div>

      {/* TIMEFRAME SELECTOR */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: THEME.inkSoft, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          Detection window
        </div>
        <div style={{ display: "flex", background: THEME.card, borderRadius: 999, padding: 4 }}>
          {[
            { k: "c5m", l: "5 MIN" },
            { k: "c1h", l: "1 HR" },
            { k: "c24h", l: "24 HR" },
          ].map((opt) => (
            <button
              key={opt.k}
              onClick={() => setWindow(opt.k)}
              style={{
                border: "none", cursor: "pointer",
                background: window === opt.k ? THEME.ink : "transparent",
                color: window === opt.k ? "white" : THEME.inkSoft,
                padding: "8px 18px", borderRadius: 999,
                fontWeight: 700, fontSize: 11, letterSpacing: "0.08em",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
            >
              {opt.l}
            </button>
          ))}
        </div>
        <div style={{ marginLeft: "auto", fontSize: 11, color: THEME.inkSoft }}>
          Thresholds: <b style={{ color: THEME.mint }}>Pump ≥ +5%</b> · <b style={{ color: THEME.coral }}>Dump ≤ −5%</b>
        </div>
      </div>

      {/* TOP ROW: Pump/Dump columns + Alerts feed */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 340px", gap: 20, marginBottom: 20 }}>
        <PumpDumpColumn
          title="PUMPING"
          subtitle="Buy signal candidates"
          coins={topPumps}
          window={window}
          accent={THEME.mint}
          icon={<Flame size={16} />}
          onPick={(s) => setActiveCoin(s)}
          activeCoin={activeCoin}
        />
        <PumpDumpColumn
          title="DUMPING"
          subtitle="Sell signal candidates"
          coins={topDumps}
          window={window}
          accent={THEME.coral}
          icon={<Snowflake size={16} />}
          onPick={(s) => setActiveCoin(s)}
          activeCoin={activeCoin}
        />
        <AlertsFeed alerts={alerts} />
      </div>

      {/* CHART ROW: active coin analysis + quick stats */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20, marginBottom: 20 }}>
        <CoinAnalysis coin={activeData} window={window} />
        <MarketPulse feed={feed} />
      </div>

      {/* ISO 20022 SECTION */}
      <SectionHeader
        icon={<Landmark size={18} />}
        title="ISO 20022 Compliant Coins"
        caption="Aligned with SWIFT / global banking messaging standard"
        accent={THEME.ink}
      />
      <CoinGrid coins={isoCoins} window={window} onPick={setActiveCoin} />

      {/* SEC DIGITAL COMMODITIES SECTION */}
      <SectionHeader
        icon={<Shield size={18} />}
        title="SEC-Classified Digital Commodities"
        caption="Joint SEC/CFTC interpretive release 33-11412 · March 17, 2026"
        accent={THEME.coral}
        badge="16 ASSETS"
      />
      <CoinGrid coins={secCoins} window={window} onPick={setActiveCoin} />

      {/* FULL MARKET TABLE */}
      <div style={{ marginTop: 32 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>All tracked markets</div>
            <div style={{ fontSize: 12, color: THEME.inkSoft, marginTop: 2 }}>
              {filteredFeed.length} of {feed.length} assets
            </div>
          </div>
          <div style={{ position: "relative" }}>
            <Search
              size={14}
              style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: THEME.inkSoft }}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search coin…"
              style={{
                border: "none", outline: "none",
                background: THEME.card,
                padding: "10px 16px 10px 38px",
                borderRadius: 999,
                fontSize: 13, fontFamily: "inherit",
                width: 240, color: THEME.ink,
              }}
            />
          </div>
        </div>

        <MarketTable feed={filteredFeed} window={window} onPick={setActiveCoin} />
      </div>

      {/* FOOTER / DISCLAIMER */}
      <div
        style={{
          marginTop: 32,
          padding: "16px 20px",
          background: THEME.chipBg,
          borderRadius: 16,
          display: "flex", alignItems: "center", gap: 14,
          fontSize: 11, color: THEME.inkSoft, lineHeight: 1.5,
        }}
      >
        <AlertTriangle size={16} style={{ color: THEME.sun, flexShrink: 0 }} />
        <span>
          <b>Demo environment.</b> Feed is simulated to mirror CryptoBubbles / CoinGecko / CoinMarketCap shape.
          Production deployment requires backend proxy (CORS + API keys) to poll the real endpoints every ~10s.
          Signals shown here are not financial advice — thresholds and indicators need live tuning.
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   SUB-COMPONENTS
   ------------------------------------------------------------------ */

function IconBtn({ children, active, onClick, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 38, height: 38, borderRadius: 12,
        border: "none", cursor: "pointer",
        background: active ? THEME.ink : THEME.card,
        color: active ? "white" : THEME.inkSoft,
        display: "grid", placeItems: "center",
        transition: "all 0.2s",
        boxShadow: active ? "0 4px 10px rgba(37,28,109,0.2)" : "none",
      }}
    >
      {children}
    </button>
  );
}

function PumpDumpColumn({ title, subtitle, coins, window, accent, icon, onPick, activeCoin }) {
  const isPump = title === "PUMPING";
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              background: isPump ? "#DCF5EC" : "#FCE1E7", color: accent,
              display: "grid", placeItems: "center",
            }}>{icon}</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: accent, letterSpacing: "0.06em" }}>
              {title}
            </div>
          </div>
          <div style={{ fontSize: 11, color: THEME.inkSoft, marginTop: 4 }}>{subtitle}</div>
        </div>
        <div style={{
          fontSize: 10, fontWeight: 700, color: accent,
          padding: "3px 8px", background: isPump ? "#DCF5EC" : "#FCE1E7",
          borderRadius: 6,
        }}>
          {coins.length} COINS
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {coins.length === 0 && (
          <div style={{ padding: "24px 0", textAlign: "center", color: THEME.haze, fontSize: 12 }}>
            No candidates in this window.
          </div>
        )}
        {coins.map((c) => {
          const pct = c[window];
          const active = c.sym === activeCoin;
          return (
            <button
              key={c.sym}
              onClick={() => onPick(c.sym)}
              style={{
                border: "none", cursor: "pointer",
                background: active ? THEME.chipBg : "transparent",
                padding: "10px 12px", borderRadius: 14,
                display: "flex", alignItems: "center", gap: 12,
                fontFamily: "inherit", textAlign: "left",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "#F6F5FA"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <CoinGlyph sym={c.sym} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{c.sym}</span>
                  <span style={{ fontSize: 11, color: THEME.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.name}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: THEME.inkSoft, marginTop: 2 }}>
                  ${fmt(c.price, c.price > 1 ? 2 : 6)}
                </div>
              </div>
              <div style={{ width: 70, height: 28 }}>
                <ResponsiveContainer>
                  <LineChart data={c.spark.slice(-20)}>
                    <Line dataKey="v" stroke={accent} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ textAlign: "right", minWidth: 60 }}>
                <div style={{
                  fontWeight: 800, fontSize: 13, color: accent,
                  display: "flex", alignItems: "center", gap: 3, justifyContent: "flex-end",
                }}>
                  {pct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {fmtPct(pct)}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function AlertsFeed({ alerts }) {
  return (
    <Card style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BellRing size={16} color={THEME.coral} />
            <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.04em" }}>
              SIGNAL FEED
            </div>
          </div>
          <div style={{ fontSize: 11, color: THEME.inkSoft, marginTop: 4 }}>
            Live · last {alerts.length}
          </div>
        </div>
      </div>

      <div
        className="scrolly"
        style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 340, overflowY: "auto", paddingRight: 4 }}
      >
        {alerts.length === 0 && (
          <div style={{ padding: "30px 0", textAlign: "center", color: THEME.haze, fontSize: 12 }}>
            Waiting for signals…
          </div>
        )}
        {alerts.map((a) => (
          <div
            key={a.id}
            style={{
              padding: "10px 12px",
              background: a.kind === "pump" ? "#ECFAF4" : "#FEF1F4",
              borderRadius: 12,
              display: "flex", alignItems: "center", gap: 10,
              borderLeft: `3px solid ${a.kind === "pump" ? THEME.mint : THEME.coral}`,
            }}
          >
            <div
              style={{
                width: 28, height: 28, borderRadius: 8,
                background: a.kind === "pump" ? THEME.mint : THEME.coral,
                color: "white",
                display: "grid", placeItems: "center",
              }}
            >
              {a.kind === "pump" ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 12 }}>
                {a.sym}{" "}
                <span style={{
                  fontSize: 10, fontWeight: 800, letterSpacing: "0.06em",
                  color: a.kind === "pump" ? THEME.mint : THEME.coral,
                }}>
                  {a.kind === "pump" ? "BUY" : "SELL"}
                </span>
              </div>
              <div style={{ fontSize: 10, color: THEME.inkSoft, marginTop: 2 }}>
                {a.t.toLocaleTimeString()} · {a.window === "c5m" ? "5m" : a.window === "c1h" ? "1h" : "24h"}
              </div>
            </div>
            <div
              style={{
                fontWeight: 800, fontSize: 12,
                color: a.kind === "pump" ? THEME.mint : THEME.coral,
              }}
            >
              {fmtPct(a.pct)}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CoinAnalysis({ coin, window }) {
  if (!coin) return null;
  const pct = coin[window];
  const isUp = pct >= 0;
  const color = isUp ? THEME.mint : THEME.coral;

  // Simple trend analysis
  const recent = coin.spark.slice(-30);
  const firstHalf = recent.slice(0, 15).reduce((s, p) => s + p.v, 0) / 15;
  const secondHalf = recent.slice(15).reduce((s, p) => s + p.v, 0) / 15;
  const momentum = ((secondHalf - firstHalf) / firstHalf) * 100;
  const vol = Math.max(...recent.map((p) => p.v)) - Math.min(...recent.map((p) => p.v));
  const volPct = (vol / coin.price) * 100;

  let signal, signalTone;
  if (pct >= 5) { signal = "STRONG BUY"; signalTone = "pump"; }
  else if (pct >= 2) { signal = "ACCUMULATE"; signalTone = "pump"; }
  else if (pct <= -5) { signal = "STRONG SELL"; signalTone = "dump"; }
  else if (pct <= -2) { signal = "DE-RISK"; signalTone = "dump"; }
  else { signal = "NEUTRAL"; signalTone = "mist"; }

  return (
    <Card>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <CoinGlyph sym={coin.sym} size={52} />
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
                {coin.name}
              </div>
              <div style={{ fontSize: 13, color: THEME.inkSoft, fontWeight: 600 }}>{coin.sym}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
              <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
                ${fmt(coin.price, coin.price > 1 ? 2 : 6)}
              </div>
              <div
                style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  color, fontSize: 14, fontWeight: 700,
                  background: isUp ? "#DCF5EC" : "#FCE1E7",
                  padding: "4px 10px", borderRadius: 999,
                }}
              >
                {isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {fmtPct(pct)}
              </div>
            </div>
          </div>
        </div>
        <Pill tone={signalTone}>
          <Zap size={11} /> {signal}
        </Pill>
      </div>

      <div style={{ height: 180, marginBottom: 16 }}>
        <ResponsiveContainer>
          <AreaChart data={coin.spark}>
            <defs>
              <linearGradient id={`grad-${coin.sym}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="t" hide />
            <YAxis domain={["auto", "auto"]} hide />
            <Tooltip
              contentStyle={{
                background: THEME.ink, border: "none",
                borderRadius: 10, color: "white",
                fontFamily: "Montserrat", fontSize: 12,
              }}
              formatter={(v) => ["$" + fmt(v, 6), "Price"]}
              labelFormatter={() => ""}
            />
            <Area dataKey="v" stroke={color} strokeWidth={2.5} fill={`url(#grad-${coin.sym})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
        <Stat label="5m" value={fmtPct(coin.c5m)} tone={coin.c5m >= 0 ? "pump" : "dump"} />
        <Stat label="1h" value={fmtPct(coin.c1h)} tone={coin.c1h >= 0 ? "pump" : "dump"} />
        <Stat label="24h" value={fmtPct(coin.c24h)} tone={coin.c24h >= 0 ? "pump" : "dump"} />
        <Stat label="VOL 24h" value={fmtMoney(coin.vol24h)} tone="ink" />
      </div>

      <div style={{ marginTop: 16, padding: "14px 16px", background: THEME.chipBg, borderRadius: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: THEME.inkSoft, letterSpacing: "0.08em", marginBottom: 6 }}>
          TREND ANALYSIS
        </div>
        <div style={{ fontSize: 12, color: THEME.ink, lineHeight: 1.55 }}>
          Short-term momentum <b style={{ color: momentum >= 0 ? THEME.mint : THEME.coral }}>{fmtPct(momentum)}</b> over the last 30 ticks.
          Intraday volatility band <b>{volPct.toFixed(2)}%</b>.{" "}
          {pct >= 5 && "Breakout pace suggests early pump phase — watch for exhaustion wicks."}
          {pct <= -5 && "Cascading sell pressure — wait for volume capitulation before re-entry."}
          {pct > -5 && pct < 5 && "Range-bound action. No strong directional signal."}
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, tone }) {
  const map = { pump: THEME.mint, dump: THEME.coral, ink: THEME.ink };
  return (
    <div style={{ background: "#FAFAFD", borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontSize: 10, color: THEME.inkSoft, fontWeight: 700, letterSpacing: "0.08em" }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 800, color: map[tone], marginTop: 3 }}>{value}</div>
    </div>
  );
}

function MarketPulse({ feed }) {
  const gainers = feed.filter((c) => c.c24h > 0).length;
  const losers = feed.length - gainers;
  const avgMove = feed.reduce((s, c) => s + Math.abs(c.c24h), 0) / feed.length;
  const hottest = [...feed].sort((a, b) => Math.abs(b.c5m) - Math.abs(a.c5m)).slice(0, 8);

  const data = hottest.map((c) => ({ sym: c.sym, mv: c.c5m }));

  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <Activity size={16} color={THEME.ink} />
        <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.04em" }}>
          MARKET PULSE
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
        <div style={{ background: "#ECFAF4", borderRadius: 12, padding: "12px 14px" }}>
          <div style={{ fontSize: 10, color: THEME.mint, fontWeight: 700, letterSpacing: "0.08em" }}>GAINERS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: THEME.mint, marginTop: 4 }}>{gainers}</div>
        </div>
        <div style={{ background: "#FEF1F4", borderRadius: 12, padding: "12px 14px" }}>
          <div style={{ fontSize: 10, color: THEME.coral, fontWeight: 700, letterSpacing: "0.08em" }}>LOSERS</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: THEME.coral, marginTop: 4 }}>{losers}</div>
        </div>
      </div>

      <div style={{ fontSize: 11, color: THEME.inkSoft, fontWeight: 700, letterSpacing: "0.06em", marginBottom: 8 }}>
        HOTTEST MOVERS · 5M
      </div>
      <div style={{ height: 150 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis
              dataKey="sym"
              axisLine={false} tickLine={false}
              tick={{ fontSize: 10, fill: THEME.inkSoft, fontFamily: "Montserrat" }}
            />
            <YAxis hide />
            <Tooltip
              contentStyle={{ background: THEME.ink, border: "none", borderRadius: 10, color: "white", fontSize: 12 }}
              formatter={(v) => [fmtPct(v), "5m"]}
            />
            <Bar dataKey="mv" radius={[6, 6, 0, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.mv >= 0 ? THEME.mint : THEME.coral} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ marginTop: 14, padding: "10px 12px", background: "#FAFAFD", borderRadius: 10, fontSize: 11, color: THEME.inkSoft }}>
        Average absolute 24h move: <b style={{ color: THEME.ink }}>{avgMove.toFixed(2)}%</b>
      </div>
    </Card>
  );
}

function SectionHeader({ icon, title, caption, accent, badge }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "28px 4px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{
          width: 38, height: 38, borderRadius: 12,
          background: accent, color: "white",
          display: "grid", placeItems: "center",
        }}>{icon}</div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>{title}</div>
          <div style={{ fontSize: 11, color: THEME.inkSoft, marginTop: 2 }}>{caption}</div>
        </div>
      </div>
      {badge && (
        <div style={{
          fontSize: 10, fontWeight: 800, letterSpacing: "0.1em",
          color: accent, padding: "6px 12px",
          background: "white", borderRadius: 999,
        }}>{badge}</div>
      )}
    </div>
  );
}

function CoinGrid({ coins, window, onPick }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
      gap: 12,
    }}>
      {coins.map((c) => {
        if (!c.price) return null;
        const pct = c[window] ?? 0;
        const isUp = pct >= 0;
        const color = isUp ? THEME.mint : THEME.coral;
        return (
          <button
            key={c.sym}
            onClick={() => onPick(c.sym)}
            style={{
              border: "none", cursor: "pointer",
              background: THEME.card, borderRadius: 18, padding: 14,
              textAlign: "left", fontFamily: "inherit",
              boxShadow: "0 1px 2px rgba(37,28,109,0.04), 0 4px 14px rgba(37,28,109,0.04)",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(37,28,109,0.12)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 1px 2px rgba(37,28,109,0.04), 0 4px 14px rgba(37,28,109,0.04)"; }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <CoinGlyph sym={c.sym} size={32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{c.sym}</div>
                <div style={{ fontSize: 10, color: THEME.inkSoft, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {c.name}
                </div>
              </div>
              <div style={{
                fontSize: 11, fontWeight: 800, color,
                display: "flex", alignItems: "center", gap: 2,
              }}>
                {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {fmtPct(pct)}
              </div>
            </div>
            <div style={{ fontSize: 16, fontWeight: 800, color: THEME.ink, letterSpacing: "-0.01em" }}>
              ${fmt(c.price, c.price > 1 ? 2 : 6)}
            </div>
            <div style={{ height: 32, marginTop: 6 }}>
              <ResponsiveContainer>
                <LineChart data={(c.spark || []).slice(-24)}>
                  <Line dataKey="v" stroke={color} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {c.note && (
              <div style={{
                marginTop: 8, fontSize: 10, color: THEME.inkSoft,
                borderTop: `1px dashed ${THEME.haze}`, paddingTop: 8,
              }}>{c.note}</div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MarketTable({ feed, window, onPick }) {
  const sorted = [...feed].sort((a, b) => Math.abs(b[window]) - Math.abs(a[window]));

  return (
    <Card pad={0}>
      <div
        className="scrolly"
        style={{ maxHeight: 440, overflowY: "auto" }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ background: "#FAFAFD", position: "sticky", top: 0, zIndex: 1 }}>
              {["ASSET", "PRICE", "5M", "1H", "24H", "VOLUME 24H", "SIGNAL", "SPARK"].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: "14px 16px", textAlign: h === "ASSET" ? "left" : "right",
                    fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
                    color: THEME.inkSoft, borderBottom: `1px solid ${THEME.bg}`,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => {
              const pct = c[window];
              const sig = classify(pct);
              return (
                <tr
                  key={c.sym}
                  onClick={() => onPick(c.sym)}
                  style={{ cursor: "pointer", transition: "background 0.15s" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#FAFAFD"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                >
                  <td style={{ padding: "12px 16px", borderBottom: `1px solid ${THEME.bg}` }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <CoinGlyph sym={c.sym} size={28} />
                      <div>
                        <div style={{ fontWeight: 700 }}>{c.sym}</div>
                        <div style={{ fontSize: 10, color: THEME.inkSoft }}>{c.name}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, borderBottom: `1px solid ${THEME.bg}` }}>
                    ${fmt(c.price, c.price > 1 ? 2 : 6)}
                  </td>
                  <PctCell v={c.c5m} />
                  <PctCell v={c.c1h} />
                  <PctCell v={c.c24h} />
                  <td style={{ padding: "12px 16px", textAlign: "right", color: THEME.inkSoft, borderBottom: `1px solid ${THEME.bg}` }}>
                    {fmtMoney(c.vol24h)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", borderBottom: `1px solid ${THEME.bg}` }}>
                    {sig === "pump" ? (
                      <Pill tone="pump"><TrendingUp size={10} /> BUY</Pill>
                    ) : sig === "dump" ? (
                      <Pill tone="dump"><TrendingDown size={10} /> SELL</Pill>
                    ) : (
                      <Pill tone="mist"><Clock size={10} /> HOLD</Pill>
                    )}
                  </td>
                  <td style={{ padding: "8px 16px", borderBottom: `1px solid ${THEME.bg}` }}>
                    <div style={{ width: 90, height: 28, marginLeft: "auto" }}>
                      <ResponsiveContainer>
                        <LineChart data={c.spark.slice(-20)}>
                          <Line
                            dataKey="v"
                            stroke={sig === "pump" ? THEME.mint : sig === "dump" ? THEME.coral : THEME.mist}
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PctCell({ v }) {
  const color = v >= 0 ? THEME.mint : THEME.coral;
  return (
    <td style={{
      padding: "12px 16px", textAlign: "right",
      fontWeight: 700, color,
      borderBottom: `1px solid ${THEME.bg}`,
    }}>
      {fmtPct(v)}
    </td>
  );
}
