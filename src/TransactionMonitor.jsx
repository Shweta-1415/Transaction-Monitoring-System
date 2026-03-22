import { useState, useEffect, useRef, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend
} from "recharts";

// ─── Data Generators ──────────────────────────────────────────────────────────
const NAMES = ["Arjun Mehta","Priya Nair","Ravi Sharma","Sneha Patel","Vikram Das","Divya Iyer","Kiran Rao","Ananya Singh","Rohit Kumar","Meera Joshi","Siddharth Bose","Lakshmi Reddy","Aditya Verma","Pooja Gupta","Neeraj Tiwari"];
const BANKS = ["HDFC","ICICI","SBI","Axis","Kotak","Yes Bank","IDFC","PNB"];
const TYPES = ["UPI","NEFT","RTGS","IMPS","Card"];
const CATEGORIES = ["Transfer","Shopping","Bill Pay","Subscription","Salary","Refund","Investment"];

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max));
const pick = arr => arr[randInt(0, arr.length)];
const fmtCurrency = n => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtTime = d => d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtDate = d => d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

let txnCounter = 5000;
const genTxn = () => {
  const amount = Math.random() < 0.05 ? rand(500000, 2000000) : rand(100, 150000);
  const isFraud = amount > 800000 || Math.random() < 0.04;
  return {
    id: `TXN${++txnCounter}`,
    from: pick(NAMES), to: pick(NAMES),
    fromBank: pick(BANKS), toBank: pick(BANKS),
    amount: Math.round(amount),
    type: pick(TYPES), category: pick(CATEGORIES),
    status: Math.random() < 0.88 ? "success" : Math.random() < 0.5 ? "pending" : "failed",
    risk: isFraud ? "high" : Math.random() < 0.15 ? "medium" : "low",
    timestamp: new Date(),
  };
};

// ─── Design Tokens ────────────────────────────────────────────────────────────
const C = {
  bg: "#F7F8FC",
  surface: "#FFFFFF",
  border: "#E8ECF4",
  text: "#1A2236",
  muted: "#8592A8",
  accent: "#2563EB",
  accentLight: "#EEF3FF",
  green: "#059669",
  greenLight: "#ECFDF5",
  red: "#DC2626",
  redLight: "#FEF2F2",
  amber: "#D97706",
  amberLight: "#FFFBEB",
  indigo: "#4F46E5",
  cyan: "#0891B2",
};

const PIE_COLORS = ["#2563EB","#059669","#DC2626","#D97706","#4F46E5"];

// ─── Reusable Components ──────────────────────────────────────────────────────
const Card = ({ children, style = {} }) => (
  <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", ...style }}>
    {children}
  </div>
);

const SectionTitle = ({ children }) => (
  <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 16 }}>{children}</div>
);

const StatusPill = ({ status }) => {
  const cfg = {
    success: { bg: C.greenLight, color: C.green, label: "Success" },
    pending:  { bg: C.amberLight, color: C.amber, label: "Pending" },
    failed:   { bg: C.redLight,   color: C.red,   label: "Failed"  },
  }[status] || {};
  return <span style={{ background: cfg.bg, color: cfg.color, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{cfg.label}</span>;
};

const RiskPill = ({ risk }) => {
  const cfg = {
    low:    { bg: C.greenLight, color: C.green, label: "Low"  },
    medium: { bg: C.amberLight, color: C.amber, label: "Med"  },
    high:   { bg: C.redLight,   color: C.red,   label: "High" },
  }[risk] || {};
  return <span style={{ background: cfg.bg, color: cfg.color, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600 }}>{cfg.label}</span>;
};

const StatCard = ({ label, value, sub, icon, accent = C.accent, trend }) => (
  <Card style={{ flex: 1, minWidth: 160 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div style={{ width: 42, height: 42, borderRadius: 12, background: accent + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{icon}</div>
      {trend !== undefined && (
        <span style={{ fontSize: 11, fontWeight: 600, color: trend > 0 ? C.green : C.red, background: trend > 0 ? C.greenLight : C.redLight, padding: "3px 8px", borderRadius: 20 }}>
          {trend > 0 ? "▲" : "▼"} {Math.abs(trend)}%
        </span>
      )}
    </div>
    <div style={{ marginTop: 14, fontSize: 26, fontWeight: 800, color: C.text, letterSpacing: -0.5 }}>{value}</div>
    <div style={{ fontSize: 13, color: C.muted, marginTop: 3 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: accent, marginTop: 3, fontWeight: 500 }}>{sub}</div>}
  </Card>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)", fontSize: 12 }}>
      {label && <div style={{ color: C.muted, marginBottom: 6, fontWeight: 500 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || C.text, fontWeight: 600 }}>
          {p.name}: {typeof p.value === "number" && p.value > 10000 ? fmtCurrency(p.value) : p.value}
        </div>
      ))}
    </div>
  );
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function TransactionMonitor() {
  const [txns, setTxns] = useState(() =>
    Array.from({ length: 40 }, (_, i) => ({ ...genTxn(), timestamp: new Date(Date.now() - (40 - i) * 3500) }))
  );
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState({ status: "all", risk: "all", type: "all", search: "" });
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("feed");
  const [alerts, setAlerts] = useState([]);
  const [volumeData, setVolumeData] = useState(() =>
    Array.from({ length: 24 }, (_, i) => ({ hour: `${i}:00`, volume: randInt(200000, 1200000), count: randInt(10, 80) }))
  );
  const [trendData] = useState(() =>
    Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (13 - i));
      return { day: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }), success: randInt(60, 95), failed: randInt(2, 15), pending: randInt(3, 20) };
    })
  );

  const addTxn = useCallback(() => {
    const t = genTxn();
    setTxns(prev => [t, ...prev].slice(0, 300));
    setVolumeData(prev => {
      const updated = [...prev];
      updated[updated.length - 1] = { ...updated[updated.length - 1], volume: updated[updated.length - 1].volume + t.amount, count: updated[updated.length - 1].count + 1 };
      return updated;
    });
    if (t.risk === "high") setAlerts(prev => [{ ...t, alertTime: new Date() }, ...prev].slice(0, 15));
  }, []);

  useEffect(() => {
    if (!paused) {
      const id = setInterval(addTxn, 1000 + Math.random() * 1000);
      return () => clearInterval(id);
    }
  }, [paused, addTxn]);

  const filtered = txns.filter(t => {
    if (filter.status !== "all" && t.status !== filter.status) return false;
    if (filter.risk !== "all" && t.risk !== filter.risk) return false;
    if (filter.type !== "all" && t.type !== filter.type) return false;
    if (filter.search && !t.id.toLowerCase().includes(filter.search.toLowerCase()) &&
        !t.from.toLowerCase().includes(filter.search.toLowerCase()) &&
        !t.to.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: txns.length,
    volume: txns.reduce((a, t) => a + t.amount, 0),
    success: txns.filter(t => t.status === "success").length,
    failed: txns.filter(t => t.status === "failed").length,
    pending: txns.filter(t => t.status === "pending").length,
    highRisk: txns.filter(t => t.risk === "high").length,
  };

  const typeData = TYPES.map(type => ({ name: type, value: txns.filter(t => t.type === type).length }));
  const categoryData = CATEGORIES.map(cat => ({
    name: cat,
    amount: txns.filter(t => t.category === cat).reduce((a, t) => a + t.amount, 0)
  })).sort((a, b) => b.amount - a.amount);

  const inputBase = {
    background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8,
    color: C.text, padding: "8px 12px", fontSize: 13, outline: "none",
    cursor: "pointer", fontFamily: "inherit",
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&display=swap');
        @keyframes slideDown { from{transform:translateY(-8px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes livePulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        .txn-row { transition: background 0.12s; cursor: pointer; }
        .txn-row:hover { background: #F0F4FF !important; }
        .nav-tab { transition: all 0.15s; border: none; cursor: pointer; font-family: inherit; }
        select:focus, input:focus { border-color: ${C.accent} !important; box-shadow: 0 0 0 3px ${C.accent}18; }
      `}</style>

      {/* ── Header ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 66, position: "sticky", top: 0, zIndex: 100, boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, background: `linear-gradient(135deg, ${C.accent}, ${C.indigo})`, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: `0 4px 12px ${C.accent}44` }}>⚡</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, color: C.text, letterSpacing: -0.4 }}>TxnWatch</div>
            <div style={{ fontSize: 10, color: C.muted, letterSpacing: 1.2, textTransform: "uppercase" }}>Transaction Intelligence</div>
          </div>
        </div>

        {/* Nav Tabs */}
        <div style={{ display: "flex", gap: 4, background: C.bg, padding: 4, borderRadius: 10, border: `1px solid ${C.border}` }}>
          {[["feed","⚡ Live Feed"], ["analytics","📊 Analytics"], ["alerts", `🚨 Alerts${alerts.length > 0 ? ` (${alerts.length})` : ""}`]].map(([key, label]) => (
            <button key={key} className="nav-tab" onClick={() => setTab(key)} style={{
              padding: "7px 18px", borderRadius: 7, fontSize: 13, fontWeight: 600, background: "none",
              color: tab === key ? C.surface : C.muted,
              background: tab === key ? C.accent : "transparent",
              boxShadow: tab === key ? `0 2px 8px ${C.accent}44` : "none",
            }}>{label}</button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: paused ? C.amberLight : C.greenLight, padding: "7px 14px", borderRadius: 20, border: `1px solid ${paused ? C.amber : C.green}33` }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: paused ? C.amber : C.green, animation: paused ? "none" : "livePulse 1.5s infinite" }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: paused ? C.amber : C.green }}>{paused ? "Paused" : "Live"}</span>
          </div>
          <button onClick={() => setPaused(p => !p)} style={{ ...inputBase, fontWeight: 600, color: paused ? C.green : C.amber, borderColor: paused ? C.green + "55" : C.amber + "55", padding: "7px 18px" }}>
            {paused ? "▶ Resume" : "⏸ Pause"}
          </button>
        </div>
      </div>

      <div style={{ padding: "28px 32px", maxWidth: 1500, margin: "0 auto" }}>

        {/* ── Stat Cards ── */}
        <div style={{ display: "flex", gap: 14, marginBottom: 26, flexWrap: "wrap" }}>
          <StatCard label="Total Transactions" value={stats.total.toLocaleString()} sub={`+${Math.floor(stats.total * 0.03)} today`} icon="📋" accent={C.accent} trend={4.2} />
          <StatCard label="Total Volume" value={fmtCurrency(stats.volume)} sub="All time" icon="💳" accent={C.indigo} trend={7.8} />
          <StatCard label="Success Rate" value={`${((stats.success / stats.total) * 100).toFixed(1)}%`} sub={`${stats.success.toLocaleString()} completed`} icon="✅" accent={C.green} trend={1.3} />
          <StatCard label="Failed" value={stats.failed} sub={`${((stats.failed / stats.total) * 100).toFixed(1)}% rate`} icon="❌" accent={C.red} trend={-2.1} />
          <StatCard label="High Risk" value={stats.highRisk} sub="Needs review" icon="🚨" accent={C.amber} />
        </div>

        {/* ── LIVE FEED ── */}
        {tab === "feed" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 310px", gap: 20 }}>
            <div>
              {/* Filter Bar */}
              <Card style={{ padding: "14px 18px", marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
                    <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: C.muted, fontSize: 15, pointerEvents: "none" }}>🔍</span>
                    <input placeholder="Search by ID or name..." value={filter.search} onChange={e => setFilter(f => ({ ...f, search: e.target.value }))}
                      style={{ ...inputBase, paddingLeft: 34, width: "100%", boxSizing: "border-box" }} />
                  </div>
                  {[["status", ["all","success","pending","failed"]], ["risk", ["all","low","medium","high"]], ["type", ["all",...TYPES]]].map(([key, opts]) => (
                    <select key={key} value={filter[key]} onChange={e => setFilter(f => ({ ...f, [key]: e.target.value }))} style={inputBase}>
                      {opts.map(o => <option key={o} value={o}>{key.charAt(0).toUpperCase()+key.slice(1)}: {o.charAt(0).toUpperCase()+o.slice(1)}</option>)}
                    </select>
                  ))}
                  <span style={{ fontSize: 12, color: C.muted, background: C.bg, padding: "5px 12px", borderRadius: 20, border: `1px solid ${C.border}` }}>{filtered.length} results</span>
                </div>
              </Card>

              {/* Table */}
              <Card style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "110px 1fr 1fr 115px 65px 95px 75px 90px", padding: "11px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: 11, fontWeight: 700, color: C.muted, letterSpacing: 1.2, textTransform: "uppercase", gap: 8 }}>
                  <div>Txn ID</div><div>From</div><div>To</div><div>Amount</div><div>Type</div><div>Status</div><div>Risk</div><div>Time</div>
                </div>
                <div style={{ maxHeight: 530, overflowY: "auto" }}>
                  {filtered.map((t, i) => (
                    <div key={t.id} className="transaction-row" onClick={() => setSelected(selected?.id === t.id ? null : t)}
                      style={{ display: "grid", gridTemplateColumns: "110px 1fr 1fr 115px 65px 95px 75px 90px", padding: "12px 20px", borderBottom: `1px solid ${C.border}`, gap: 8, alignItems: "center", animation: i === 0 ? "slideDown 0.3s ease" : "none", background: selected?.id === t.id ? C.accentLight : C.surface }}>
                      <div style={{ color: C.accent, fontSize: 11, fontFamily: "'DM Mono', monospace", fontWeight: 500 }}>{t.id}</div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{t.from}</div>
                        <div style={{ fontSize: 11, color: C.muted }}>{t.fromBank}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{t.to}</div>
                        <div style={{ fontSize: 11, color: C.muted }}>{t.toBank}</div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 13, fontFamily: "'DM Mono', monospace" }}>{fmtCurrency(t.amount)}</div>
                      <div style={{ fontSize: 12, color: C.muted, fontWeight: 500 }}>{t.type}</div>
                      <div><StatusPill status={t.status} /></div>
                      <div><RiskPill risk={t.risk} /></div>
                      <div style={{ fontSize: 11, color: C.muted, fontFamily: "'DM Mono', monospace" }}>{fmtTime(t.timestamp)}</div>
                    </div>
                  ))}
                  {filtered.length === 0 && (
                    <div style={{ padding: 52, textAlign: "center", color: C.muted }}>
                      <div style={{ fontSize: 36, marginBottom: 10 }}>🔎</div>
                      <div>No transactions match your filters</div>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Right Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {selected ? (
                <Card style={{ animation: "fadeIn 0.2s ease" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <SectionTitle>Transaction Detail</SectionTitle>
                    <button onClick={() => setSelected(null)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 7, padding: "4px 10px", cursor: "pointer", color: C.muted, fontSize: 13, fontFamily: "inherit" }}>✕</button>
                  </div>
                  <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                    <StatusPill status={selected.status} />
                    <RiskPill risk={selected.risk} />
                  </div>
                  {[["Transaction ID", selected.id], ["From", selected.from], ["To", selected.to],
                    ["From Bank", selected.fromBank], ["To Bank", selected.toBank],
                    ["Amount", fmtCurrency(selected.amount)], ["Type", selected.type],
                    ["Category", selected.category], ["Date", fmtDate(selected.timestamp)],
                    ["Time", fmtTime(selected.timestamp)]
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 12, color: C.muted }}>{k}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, textAlign: "right", maxWidth: 160, wordBreak: "break-all" }}>{v}</span>
                    </div>
                  ))}
                </Card>
              ) : (
                <Card style={{ textAlign: "center", padding: 36, color: C.muted }}>
                  <div style={{ fontSize: 32, marginBottom: 10 }}>👆</div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Click any row to inspect</div>
                </Card>
              )}

              {/* Donut chart */}
              <Card>
                <SectionTitle>By Payment Type</SectionTitle>
                <ResponsiveContainer width="100%" height={175}>
                  <PieChart>
                    <Pie data={typeData} cx="50%" cy="50%" innerRadius={44} outerRadius={72} dataKey="value" paddingAngle={3}>
                      {typeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
                  {typeData.map((d, i) => (
                    <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.muted }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {d.name} ({d.value})
                    </div>
                  ))}
                </div>
              </Card>

              {/* Status bars */}
              <Card>
                <SectionTitle>Status Breakdown</SectionTitle>
                {[["Success", stats.success, C.green], ["Pending", stats.pending, C.amber], ["Failed", stats.failed, C.red]].map(([label, count, color]) => (
                  <div key={label} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12 }}>
                      <span style={{ fontWeight: 500 }}>{label}</span>
                      <span style={{ color, fontWeight: 700 }}>{count} <span style={{ color: C.muted, fontWeight: 400 }}>({((count / stats.total) * 100).toFixed(1)}%)</span></span>
                    </div>
                    <div style={{ background: C.bg, borderRadius: 6, height: 7, overflow: "hidden" }}>
                      <div style={{ background: color, width: `${(count / stats.total) * 100}%`, height: "100%", borderRadius: 6, transition: "width 0.5s ease" }} />
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        )}

        {/* ── ANALYTICS TAB ── */}
        {tab === "analytics" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

            <Card style={{ gridColumn: "1 / -1" }}>
              <SectionTitle>Hourly Transaction Volume</SectionTitle>
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={volumeData}>
                  <defs>
                    <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={C.accent} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={C.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="hour" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} interval={3} />
                  <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => "₹"+(v/100000).toFixed(0)+"L"} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="volume" name="Volume" stroke={C.accent} strokeWidth={2.5} fill="url(#volGrad)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <SectionTitle>14-Day Status Trend</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="success" name="Success" stroke={C.green} strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="failed" name="Failed" stroke={C.red} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pending" name="Pending" stroke={C.amber} strokeWidth={2} dot={false} strokeDasharray="5 3" />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <SectionTitle>Volume by Category</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={categoryData} barSize={22} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false} />
                  <XAxis type="number" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => "₹"+(v/100000).toFixed(0)+"L"} />
                  <YAxis type="category" dataKey="name" tick={{ fill: C.text, fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} width={88} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="amount" name="Amount" radius={[0, 5, 5, 0]}>
                    {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <SectionTitle>Transactions by Type</SectionTitle>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={typeData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: C.text, fontSize: 13, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                    {typeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card style={{ gridColumn: "1 / -1" }}>
              <SectionTitle>Risk Distribution</SectionTitle>
              <div style={{ display: "flex", gap: 16 }}>
                {[
                  ["🟢 Low Risk",    txns.filter(t => t.risk === "low").length,    C.green, C.greenLight],
                  ["🟡 Medium Risk", txns.filter(t => t.risk === "medium").length, C.amber, C.amberLight],
                  ["🔴 High Risk",   txns.filter(t => t.risk === "high").length,   C.red,   C.redLight],
                ].map(([label, count, color, bg]) => (
                  <div key={label} style={{ flex: 1, background: bg, borderRadius: 12, padding: "22px 24px", border: `1px solid ${color}22` }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color, marginBottom: 8 }}>{label}</div>
                    <div style={{ fontSize: 36, fontWeight: 800, color }}>{count}</div>
                    <div style={{ fontSize: 12, color, opacity: 0.7, marginTop: 4 }}>{((count / stats.total) * 100).toFixed(1)}% of total</div>
                    <div style={{ marginTop: 14, background: color + "22", borderRadius: 5, height: 7 }}>
                      <div style={{ background: color, width: `${(count / stats.total) * 100}%`, height: "100%", borderRadius: 5, transition: "width 0.6s ease" }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ── ALERTS TAB ── */}
        {tab === "alerts" && (
          <div>
            {alerts.length === 0 ? (
              <Card style={{ padding: 72, textAlign: "center" }}>
                <div style={{ fontSize: 52, marginBottom: 14 }}>🛡️</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 6 }}>All Clear</div>
                <div style={{ color: C.muted, fontSize: 14 }}>No high-risk alerts detected. System is healthy.</div>
              </Card>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div style={{ fontWeight: 800, color: C.red, fontSize: 16 }}>🚨 {alerts.length} High-Risk Alert{alerts.length > 1 ? "s" : ""}</div>
                  <button onClick={() => setAlerts([])} style={{ ...inputBase, fontSize: 12, color: C.muted, padding: "6px 14px", fontWeight: 600 }}>Clear All</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {alerts.map(a => (
                    <Card key={a.id} style={{ borderLeft: `4px solid ${C.red}`, padding: "18px 22px", animation: "slideDown 0.3s ease" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                            <span style={{ background: C.redLight, color: C.red, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>HIGH RISK</span>
                            <span style={{ fontSize: 12, color: C.muted, fontFamily: "'DM Mono', monospace" }}>{a.id}</span>
                            <StatusPill status={a.status} />
                          </div>
                          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>{a.from} → {a.to}</div>
                          <div style={{ fontSize: 12, color: C.muted }}>{a.fromBank} → {a.toBank} &nbsp;·&nbsp; {a.type} &nbsp;·&nbsp; {a.category}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 22, fontWeight: 800, color: C.red, fontFamily: "'DM Mono', monospace" }}>{fmtCurrency(a.amount)}</div>
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 5 }}>{fmtTime(a.alertTime)}</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 36, color: C.muted, fontSize: 12, paddingBottom: 16 }}>
          TRansactionWatch · Live Transaction Intelligence · {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </div>
      </div>
    </div>
  );
}
