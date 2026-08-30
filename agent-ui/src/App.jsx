import React, { useState, useEffect, useCallback } from "react";
import {
  ShoppingCart, Search, Brain, ShieldAlert, CheckCircle2, AlertTriangle,
  Hourglass, User, Zap, Activity, Table2, ShieldCheck, TrendingUp, Radio,
  RefreshCw, Search as SearchIcon, Bell, Moon, Server
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

const EVENT_META = {
  TRIGGER_RECEIVED: { icon: ShoppingCart, color: "#38bdf8" },
  PRODUCT_MATCHED: { icon: Search, color: "#a78bfa" },
  LLM_REASONING: { icon: Brain, color: "#818cf8" },
  POLICY_DECISION: { icon: ShieldAlert, color: "#fbbf24" },
  QUEUED_FOR_APPROVAL: { icon: Hourglass, color: "#fbbf24" },
  PAYMENT_ATTEMPT: { icon: Activity, color: "#94a3b8" },
  PAYMENT_SUCCEEDED: { icon: CheckCircle2, color: "#34d399" },
  PAYMENT_FAILED: { icon: AlertTriangle, color: "#fb7185" },
  HUMAN_DECISION: { icon: User, color: "#38bdf8" },
  NO_MATCH_FOUND: { icon: AlertTriangle, color: "#94a3b8" },
};

const STATUS_COLOR = {
  completed: { bg: "rgba(52,211,153,0.15)", text: "#34d399", ring: "rgba(52,211,153,0.3)" },
  failed: { bg: "rgba(251,113,133,0.15)", text: "#fb7185", ring: "rgba(251,113,133,0.3)" },
  pending_approval: { bg: "rgba(251,191,36,0.15)", text: "#fbbf24", ring: "rgba(251,191,36,0.3)" },
  rejected: { bg: "rgba(148,163,184,0.15)", text: "#94a3b8", ring: "rgba(148,163,184,0.3)" },
  budget_blocked: { bg: "rgba(251,146,60,0.15)", text: "#fb923c", ring: "rgba(251,146,60,0.3)" },
};

function useBackend(path, intervalMs = null, refreshKey = 0) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    fetch(`${API_BASE}${path}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { setData(d); setError(null); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, [path]);

  useEffect(() => {
    load();
    if (intervalMs) {
      const id = setInterval(load, intervalMs);
      return () => clearInterval(id);
    }
  }, [load, intervalMs, refreshKey]);

  return { data, error, loading, reload: load };
}

function GlobalStyles() {
  return (
    <style>{`
      * { box-sizing: border-box; }
      @keyframes slideFade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes barFill { from { width: 0%; } }
      @keyframes ringPulse { 0% { box-shadow: 0 0 0 0 rgba(52,211,153,0.5); } 70% { box-shadow: 0 0 0 6px rgba(52,211,153,0); } 100% { box-shadow: 0 0 0 0 rgba(52,211,153,0); } }
      @keyframes floatBlob { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(20px,-30px) scale(1.05); } }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

      .page-fade { animation: fadeIn 0.5s ease both; }
      .feed-item { animation: slideFade 0.45s cubic-bezier(0.16,1,0.3,1) both; }
      .bar-fill { animation: barFill 1.1s cubic-bezier(0.16,1,0.3,1); }
      .pulse-dot { animation: ringPulse 2s infinite; }
      .blob { animation: floatBlob 12s ease-in-out infinite; }

      .glow-card { transition: transform 0.35s cubic-bezier(0.16,1,0.3,1), box-shadow 0.35s ease, border-color 0.35s ease; }
      .glow-card:hover { transform: translateY(-4px); border-color: rgba(129,140,248,0.5) !important; box-shadow: 0 24px 48px -16px rgba(79,70,229,0.35), 0 0 0 1px rgba(129,140,248,0.15) inset !important; }

      .nav-item { transition: all 0.25s cubic-bezier(0.16,1,0.3,1); cursor: pointer; }
      .nav-item:hover { background: rgba(99,102,241,0.08); color: #e2e8f0 !important; }

      .btn-primary { transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease; cursor: pointer; }
      .btn-primary:hover:not(:disabled) { filter: brightness(1.15); transform: translateY(-1px); box-shadow: 0 10px 24px -6px rgba(99,102,241,0.55) !important; }
      .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

      .btn-ghost { transition: all 0.25s ease; cursor: pointer; }
      .btn-ghost:hover:not(:disabled) { background: rgba(148,163,184,0.08); border-color: rgba(148,163,184,0.4) !important; }
      .btn-ghost:disabled { opacity: 0.5; cursor: not-allowed; }

      .input-field { transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease; }
      .input-field:focus { outline: none; border-color: #818cf8 !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }

      .table-row { transition: background 0.2s ease; }
      .table-row:hover { background: rgba(99,102,241,0.06) !important; }

      .icon-badge { transition: transform 0.3s ease; }
      .feed-item:hover .icon-badge { transform: scale(1.1) rotate(-4deg); }

      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 8px; }
      ::-webkit-scrollbar-thumb:hover { background: #334155; }
    `}</style>
  );
}

function AmbientBackground() {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", zIndex: 0, pointerEvents: "none" }}>
      <div className="blob" style={{ position: "absolute", top: -120, left: -60, width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.18), transparent 70%)", filter: "blur(40px)" }} />
      <div className="blob" style={{ position: "absolute", top: 200, right: -100, width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.14), transparent 70%)", filter: "blur(50px)", animationDelay: "3s" }} />
      <div className="blob" style={{ position: "absolute", bottom: -140, left: "35%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.10), transparent 70%)", filter: "blur(45px)", animationDelay: "6s" }} />
    </div>
  );
}

const glass = {
  background: "linear-gradient(180deg, rgba(15,23,42,0.75), rgba(2,6,23,0.65))",
  backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(148,163,184,0.10)",
  boxShadow: "0 1px 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.65)",
};

const s = {
  page: { minHeight: 760, background: "#020617", position: "relative", display: "flex", fontFamily: "system-ui, sans-serif", overflow: "hidden" },
  sidebar: { width: 244, flexShrink: 0, background: "rgba(2,6,23,0.85)", backdropFilter: "blur(20px)", borderRight: "1px solid rgba(148,163,184,0.08)", padding: 18, display: "flex", flexDirection: "column", position: "relative", zIndex: 1 },
  logoRow: { display: "flex", alignItems: "center", gap: 12, padding: "4px 4px 0", marginBottom: 36 },
  logoBox: { width: 38, height: 38, borderRadius: 12, background: "linear-gradient(135deg,#6366f1,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 20px -4px rgba(99,102,241,0.6), 0 0 0 1px rgba(255,255,255,0.08) inset" },
  navItem: (active) => ({
    width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10,
    fontSize: 14, fontWeight: 500, border: "none", marginBottom: 3, textAlign: "left",
    background: active ? "linear-gradient(90deg,#4f46e5,#8b5cf6)" : "transparent",
    color: active ? "#fff" : "#94a3b8",
    boxShadow: active ? "0 8px 20px -6px rgba(79,70,229,0.55), 0 0 0 1px rgba(255,255,255,0.08) inset" : "none",
  }),
  main: { flex: 1, padding: 28, overflow: "auto", position: "relative", zIndex: 1 },
  card: { ...glass, borderRadius: 18, padding: 18 },
  input: { width: "100%", marginTop: 5, background: "rgba(2,6,23,0.7)", border: "1px solid rgba(148,163,184,0.15)", borderRadius: 9, padding: "9px 12px", fontSize: 14, color: "#e2e8f0" },
};

function BackendOffline() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 16px", textAlign: "center" }}>
      <ShieldAlert size={32} color="#475569" style={{ marginBottom: 10 }} />
      <p style={{ color: "#94a3b8", fontWeight: 500, margin: 0 }}>Backend not connected</p>
      <p style={{ color: "#475569", fontSize: 13, margin: "6px 0 0" }}>
        Run <code style={{ background: "rgba(148,163,184,0.1)", padding: "2px 6px", borderRadius: 4, color: "#cbd5e1" }}>uvicorn app.main:app --reload --reload-dir app</code>
      </p>
    </div>
  );
}

function BackendStatus() {
  const { data, error } = useBackend("/health", 5000);
  const online = !error && data && data.status === "healthy";
  return (
    <div style={{ paddingTop: 16, borderTop: "1px solid rgba(148,163,184,0.08)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(2,6,23,0.5)", border: "1px solid rgba(148,163,184,0.08)" }}>
        <div style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: online ? "rgba(52,211,153,0.12)" : "rgba(251,113,133,0.12)" }}>
          <Server size={14} color={online ? "#34d399" : "#fb7185"} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 500, color: "#e2e8f0" }}>Backend</p>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span className={online ? "pulse-dot" : ""} style={{ width: 6, height: 6, borderRadius: "50%", background: online ? "#34d399" : "#fb7185", flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: online ? "#34d399" : "#fb7185" }}>{online ? "Online" : "Offline"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ tab, setTab }) {
  const items = [
    { key: "dashboard", label: "Dashboard", icon: Activity },
    { key: "audit", label: "Audit log", icon: Radio },
    { key: "history", label: "Offer history", icon: Table2 },
    { key: "guardrails", label: "Guardrails", icon: ShieldCheck },
  ];
  return (
    <aside style={s.sidebar}>
      <div style={s.logoRow}>
        <div style={s.logoBox}><Zap size={18} color="#fff" /></div>
        <div>
          <p style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: 0, lineHeight: 1.2, letterSpacing: -0.2 }}>Upsell Intelligence</p>
          <p style={{ color: "#64748b", fontSize: 12, margin: 0 }}>AI agent control</p>
        </div>
      </div>
      <nav style={{ flex: 1 }}>
        {items.map((it) => {
          const Icon = it.icon;
          const active = tab === it.key;
          return (
            <button key={it.key} className="nav-item" style={s.navItem(active)} onClick={() => setTab(it.key)}>
              <Icon size={16} /> {it.label}
            </button>
          );
        })}
      </nav>
      <BackendStatus />
    </aside>
  );
}

function TopBar({ title, subtitle, onRefresh }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
      <div>
        <h1 style={{ color: "#fff", fontSize: 22, fontWeight: 600, margin: 0, letterSpacing: -0.4 }}>{title}</h1>
        <p style={{ color: "#64748b", fontSize: 14, margin: "5px 0 0" }}>{subtitle}</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {onRefresh && (
          <button className="btn-ghost" onClick={onRefresh} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#94a3b8", background: "rgba(15,23,42,0.7)", border: "1px solid rgba(148,163,184,0.15)", borderRadius: 9, padding: "8px 14px" }}>
            <RefreshCw size={14} /> Refresh
          </button>
        )}
        <button className="btn-ghost" style={{ position: "relative", width: 38, height: 38, borderRadius: 10, background: "rgba(15,23,42,0.7)", border: "1px solid rgba(148,163,184,0.15)", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
          <Bell size={16} />
        </button>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#a855f7)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 12, fontWeight: 600, boxShadow: "0 8px 20px -4px rgba(99,102,241,0.5)" }}>
          JP
        </div>
      </div>
    </div>
  );
}

function GuardrailCard({ label, value, sub }) {
  return (
    <div className="glow-card" style={s.card}>
      <p style={{ color: "#64748b", fontSize: 12, margin: "0 0 10px", fontWeight: 500 }}>{label}</p>
      <p style={{ color: "#fff", fontSize: 26, fontWeight: 600, margin: 0, letterSpacing: -0.5, fontVariantNumeric: "tabular-nums" }}>{value}</p>
      <p style={{ color: "#475569", fontSize: 11, margin: "14px 0 0", textTransform: "uppercase", letterSpacing: 0.6, fontWeight: 500 }}>{sub}</p>
    </div>
  );
}

function GuardrailsRow() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
      <GuardrailCard label="Daily budget cap" value="₹10,000" sub="Resets daily" />
      <GuardrailCard label="Max discount" value="20%" sub="Hard limit" />
      <GuardrailCard label="Offers / customer / day" value="3" sub="Max" />
      <GuardrailCard label="Human approval threshold" value="₹1000" sub="Above this, needs a click" />
    </div>
  );
}

function LiveFeed({ limit = 20, tall = false, maxHeight = 560 }) {
  const { data, error, loading } = useBackend(`/audit-log?limit=${limit}`, 5000);
  return (
    <div style={s.card}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
        <div style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(129,140,248,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Radio size={14} color="#818cf8" />
        </div>
        <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: 0 }}>Live feed</h2>
      </div>

      {error && <BackendOffline />}
      {!error && loading && <p style={{ color: "#475569", fontSize: 13 }}>Loading...</p>}
      {!error && data && data.length === 0 && <p style={{ color: "#475569", fontSize: 13 }}>No events yet — trigger a cart event.</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 14, maxHeight: tall ? maxHeight : "none", overflowY: tall ? "auto" : "visible" }}>
        {!error && data && data.map((entry, i) => {
          const meta = EVENT_META[entry.event_type] || { icon: Activity, color: "#94a3b8" };
          const Icon = meta.icon;
          return (
            <div key={entry.id} className="feed-item" style={{ display: "flex", gap: 11, animationDelay: `${Math.min(i, 8) * 60}ms` }}>
              <div className="icon-badge" style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: `${meta.color}1f`, border: `1px solid ${meta.color}44`, boxShadow: `0 0 14px ${meta.color}33` }}>
                <Icon size={14} color={meta.color} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ color: "#e2e8f0", fontSize: 13, fontWeight: 500 }}>{entry.event_type.replace(/_/g, " ")}</span>
                  <span style={{ fontSize: 11, color: "#64748b", background: "rgba(148,163,184,0.1)", padding: "1px 7px", borderRadius: 6 }}>{entry.actor}</span>
                  {entry.offer_id && <span style={{ fontSize: 11, color: "#475569" }}>offer #{entry.offer_id}</span>}
                  <span style={{ fontSize: 11, color: "#475569", marginLeft: "auto" }}>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                </div>
                <p style={{ color: "#94a3b8", fontSize: 13, lineHeight: 1.45, margin: "3px 0 0", wordBreak: "break-word" }}>{entry.details}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PendingApprovals({ refreshKey, bumpRefresh }) {
  const { data, error, loading, reload } = useBackend("/approvals/pending", 5000, refreshKey);
  const [busyId, setBusyId] = useState(null);
  const [justApproved, setJustApproved] = useState(null); // { productName, url }

  const decide = async (id, approve, productName) => {
    setBusyId(id);
    try {
      const r = await fetch(`${API_BASE}/approvals/${id}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approve }),
      });
      if (!r.ok) throw new Error(await r.text());
      const updated = await r.json();
      if (approve && updated.razorpay_payment_link_url) {
        setJustApproved({ productName, url: updated.razorpay_payment_link_url });
      }
      reload();
      bumpRefresh();
    } catch (e) {
      alert(`Could not submit decision: ${e.message}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={s.card}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(251,191,36,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Hourglass size={14} color="#fbbf24" />
          </div>
          <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: 0 }}>Pending approvals</h2>
        </div>
        {data && (
          <span style={{ fontSize: 12, padding: "4px 10px", borderRadius: 99, background: "rgba(251,191,36,0.15)", color: "#fbbf24", fontWeight: 500, border: "1px solid rgba(251,191,36,0.25)" }}>
            {data.length} action{data.length !== 1 ? "s" : ""} required
          </span>
        )}
      </div>

      {justApproved && (
        <a
          href={justApproved.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setTimeout(() => setJustApproved(null), 300)}
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14, textDecoration: "none" }}
        >
          <span style={{ fontSize: 13, color: "#34d399" }}>
            <CheckCircle2 size={14} style={{ marginRight: 6, verticalAlign: -2 }} />
            Approved — link ready for {justApproved.productName}
          </span>
          <span style={{ fontSize: 12, color: "#34d399", fontWeight: 600 }}>Open ↗</span>
        </a>
      )}

      {error && <BackendOffline />}
      {!error && loading && <p style={{ color: "#475569", fontSize: 13 }}>Loading...</p>}
      {!error && data && data.length === 0 && <p style={{ color: "#475569", fontSize: 13 }}>Nothing pending right now.</p>}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {!error && data && data.map((offer) => (
          <div key={offer.id} className="glow-card" style={{ background: "rgba(2,6,23,0.55)", borderRadius: 14, padding: 16, border: "1px solid rgba(148,163,184,0.08)", borderLeft: "3px solid #f59e0b" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div>
                <p style={{ color: "#fff", fontWeight: 500, fontSize: 14, margin: 0 }}>{offer.recommended_product_name}</p>
                <p style={{ color: "#64748b", fontSize: 12, margin: "3px 0 0" }}>Customer ID: <span style={{ color: "#cbd5e1" }}>{offer.customer_id}</span></p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <p style={{ color: "#fff", fontWeight: 600, margin: 0, fontVariantNumeric: "tabular-nums" }}>₹{offer.offer_amount_inr.toLocaleString("en-IN")}</p>
                <p style={{ color: "#fbbf24", fontSize: 12, margin: 0 }}>{offer.discount_percent}% off</p>
              </div>
            </div>

            <p style={{ color: "#94a3b8", fontSize: 13, fontStyle: "italic", margin: "10px 0 0" }}>&ldquo;{offer.offer_copy}&rdquo;</p>

            <div style={{ display: "flex", gap: 8, marginTop: 10, background: "rgba(15,23,42,0.7)", borderRadius: 10, padding: 11, border: "1px solid rgba(148,163,184,0.06)" }}>
              <Brain size={14} color="#818cf8" style={{ marginTop: 2, flexShrink: 0 }} />
              <p style={{ color: "#94a3b8", fontSize: 12, lineHeight: 1.55, margin: 0 }}>{offer.llm_reasoning}</p>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 10, background: "rgba(245,158,11,0.08)", borderRadius: 10, padding: 11, border: "1px solid rgba(245,158,11,0.15)" }}>
              <ShieldAlert size={14} color="#fbbf24" style={{ marginTop: 2, flexShrink: 0 }} />
              <p style={{ color: "#fbbf24", fontSize: 12, lineHeight: 1.5, margin: 0 }}>{offer.policy_reason}</p>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button
                className="btn-ghost"
                disabled={busyId === offer.id}
                onClick={() => decide(offer.id, false)}
                style={{ flex: 1, fontSize: 14, fontWeight: 500, borderRadius: 9, padding: "9px 0", border: "1px solid rgba(148,163,184,0.2)", background: "transparent", color: "#cbd5e1" }}
              >
                Reject
              </button>
              <button
                className="btn-primary"
                disabled={busyId === offer.id}
                onClick={() => decide(offer.id, true, offer.recommended_product_name)}
                style={{ flex: 1, fontSize: 14, fontWeight: 500, borderRadius: 9, padding: "9px 0", border: "none", background: "linear-gradient(90deg,#4f46e5,#8b5cf6)", color: "#fff", boxShadow: "0 8px 20px -6px rgba(79,70,229,0.55)", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                <CheckCircle2 size={14} /> {busyId === offer.id ? "Approving..." : "Approve offer"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AddCustomerForm({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const submit = async () => {
    if (!name.trim() || !email.trim()) { setErr("Name and email required"); return; }
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`${API_BASE}/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      if (!r.ok) throw new Error(await r.text());
      const created = await r.json();
      setName(""); setEmail(""); setOpen(false);
      onAdded(created.id);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        className="btn-ghost"
        onClick={() => setOpen(true)}
        style={{ fontSize: 12, color: "#a78bfa", background: "transparent", border: "none", padding: "4px 0", cursor: "pointer", textAlign: "left" }}
      >
        + Add new customer
      </button>
    );
  }

  return (
    <div style={{ background: "rgba(2,6,23,0.6)", border: "1px solid rgba(148,163,184,0.12)", borderRadius: 10, padding: 10, marginTop: 4 }}>
      <input
        className="input-field"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{ ...s.input, marginTop: 0, marginBottom: 8 }}
      />
      <input
        className="input-field"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={{ ...s.input, marginTop: 0, marginBottom: 8 }}
      />
      {err && <p style={{ color: "#fb7185", fontSize: 11, margin: "0 0 8px" }}>{err}</p>}
      <div style={{ display: "flex", gap: 6 }}>
        <button className="btn-primary" disabled={busy} onClick={submit} style={{ flex: 1, fontSize: 12, fontWeight: 500, borderRadius: 7, padding: "7px 0", border: "none", background: "linear-gradient(90deg,#4f46e5,#8b5cf6)", color: "#fff" }}>
          {busy ? "Adding..." : "Add"}
        </button>
        <button className="btn-ghost" onClick={() => { setOpen(false); setErr(null); }} style={{ flex: 1, fontSize: 12, fontWeight: 500, borderRadius: 7, padding: "7px 0", border: "1px solid rgba(148,163,184,0.2)", background: "transparent", color: "#94a3b8" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function TriggerDemoPanel({ bumpRefresh }) {
  const { data: products } = useBackend("/catalog");
  const { data: customers, reload: reloadCustomers } = useBackend("/customers");

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [scenario, setScenario] = useState("none");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (customers && customers.length && !customerId) setCustomerId(String(customers[0].id));
  }, [customers]); // eslint-disable-line
  useEffect(() => {
    if (products && products.length && !productId) setProductId(String(products[0].id));
  }, [products]); // eslint-disable-line

  const submit = async () => {
    setBusy(true);
    setResult(null);
    try {
      const body = { customer_id: Number(customerId), product_id: Number(productId), quantity: Number(quantity) };
      if (scenario !== "none") body.simulate_failure = scenario;
      const r = await fetch(`${API_BASE}/trigger/cart-event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      setResult({ ok: r.ok, data });
      bumpRefresh();
    } catch (e) {
      setResult({ ok: false, data: { detail: e.message } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={s.card}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
        <div style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(167,139,250,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Zap size={14} color="#a78bfa" />
        </div>
        <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: 0 }}>Trigger demo event</h2>
      </div>
      <p style={{ color: "#64748b", fontSize: 12, margin: "0 0 16px" }}>Fires a real cart event at your backend.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <label style={{ fontSize: 12, color: "#64748b" }}>Customer</label>
          <select className="input-field" style={s.input} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            {(!customers || customers.length === 0) && <option value="">No customers seeded</option>}
            {customers && customers.map((c) => <option key={c.id} value={c.id}>#{c.id} — {c.name}</option>)}
          </select>
          <div style={{ marginTop: 6 }}>
            <AddCustomerForm onAdded={(newId) => { reloadCustomers(); setCustomerId(String(newId)); }} />
          </div>
        </div>
        <div>
          <label style={{ fontSize: 12, color: "#64748b" }}>Product</label>
          <select className="input-field" style={s.input} value={productId} onChange={(e) => setProductId(e.target.value)}>
            {(!products || products.length === 0) && <option value="">No products seeded</option>}
            {products && products.map((p) => <option key={p.id} value={p.id}>#{p.id} — {p.name} (₹{p.price_inr})</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: "#64748b" }}>Quantity</label>
          <input className="input-field" style={s.input} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
        <div>
          <label style={{ fontSize: 12, color: "#64748b" }}>Simulate scenario</label>
          <select className="input-field" style={s.input} value={scenario} onChange={(e) => setScenario(e.target.value)}>
            <option value="none">None</option>
            <option value="api_timeout">API timeout</option>
            <option value="invalid_payload">Invalid payload</option>
          </select>
        </div>
        <button className="btn-primary" disabled={busy} onClick={submit} style={{ width: "100%", background: "linear-gradient(90deg,#4f46e5,#8b5cf6)", color: "#fff", fontSize: 14, fontWeight: 500, borderRadius: 9, padding: "11px 0", border: "none", boxShadow: "0 10px 24px -6px rgba(79,70,229,0.5)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <TrendingUp size={16} /> {busy ? "Triggering..." : "Run simulation"}
        </button>

        {result && (
          <div style={{ background: result.ok ? "rgba(15,23,42,0.7)" : "rgba(244,63,94,0.1)", border: `1px solid ${result.ok ? "rgba(148,163,184,0.15)" : "rgba(244,63,94,0.3)"}`, borderRadius: 10, padding: 10 }}>
            {result.ok && result.data.razorpay_payment_link_url && (
              <a
                href={result.data.razorpay_payment_link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginBottom: 10, background: "linear-gradient(90deg,#059669,#10b981)", color: "#fff", fontSize: 13, fontWeight: 500, borderRadius: 8, padding: "9px 0", textDecoration: "none" }}
              >
                <CheckCircle2 size={14} /> Open payment link ↗
              </a>
            )}
            <p style={{ margin: "0 0 6px", fontSize: 11, color: "#64748b", fontWeight: 500 }}>
              Status: <span style={{ color: result.ok ? "#94a3b8" : "#fb7185" }}>{result.data.status || result.data.detail}</span>
            </p>
            <div style={{ maxHeight: 140, overflowY: "auto" }}>
              <pre style={{ margin: 0, fontSize: 11, color: result.ok ? "#94a3b8" : "#fb7185", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {JSON.stringify(result.data, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RecentPaymentLinks({ refreshKey }) {
  const { data, error } = useBackend("/audit-log?limit=300", null, refreshKey);

  const links = React.useMemo(() => {
    if (!data) return [];
    return data
      .filter((e) => e.event_type === "PAYMENT_SUCCEEDED")
      .map((e) => {
        const match = e.details.match(/https?:\/\/\S+/);
        return match ? { id: e.id, offerId: e.offer_id, url: match[0], timestamp: e.timestamp } : null;
      })
      .filter(Boolean)
      .slice(0, 6);
  }, [data]);

  if (error || links.length === 0) return null;

  return (
    <div style={{ ...s.card, marginTop: 24 }}>
      <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: "0 0 14px" }}>Recent payment links</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {links.map((l) => (
          <a
            key={l.id}
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="table-row"
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "rgba(2,6,23,0.5)", border: "1px solid rgba(148,163,184,0.1)", borderRadius: 10, padding: "10px 14px", textDecoration: "none" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <CheckCircle2 size={14} color="#34d399" style={{ flexShrink: 0 }} />
              <span style={{ color: "#cbd5e1", fontSize: 13 }}>Offer #{l.offerId}</span>
              <span style={{ color: "#475569", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.url}</span>
            </div>
            <span style={{ color: "#818cf8", fontSize: 12, fontWeight: 500, flexShrink: 0 }}>Open ↗</span>
          </a>
        ))}
      </div>
    </div>
  );
}

function OfferHistoryTable({ refreshKey, full = false }) {
  const { data, error, loading } = useBackend(`/audit-log?limit=300`, null, refreshKey);

  const offerRows = React.useMemo(() => {
    if (!data) return [];
    const seen = new Map();
    data.forEach((e) => {
      if (e.offer_id == null) return;
      if (!seen.has(e.offer_id)) {
        seen.set(e.offer_id, { id: e.offer_id, lastEvent: e.event_type, lastStatus: e.status, lastDetails: e.details, timestamp: e.timestamp });
      }
    });
    return Array.from(seen.values()).sort((a, b) => b.id - a.id).slice(0, full ? 100 : 8);
  }, [data, full]);

  return (
    <div style={{ ...s.card, marginTop: full ? 0 : 24 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: 0 }}>{full ? "Offer history" : "Recent offer history"}</h2>
      </div>

      {error && <BackendOffline />}
      {!error && loading && <p style={{ color: "#475569", fontSize: 13 }}>Loading...</p>}
      {!error && offerRows.length === 0 && <p style={{ color: "#475569", fontSize: 13 }}>No offers yet.</p>}

      {!error && offerRows.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", fontSize: 14, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "#64748b", fontSize: 12, borderBottom: "1px solid rgba(148,163,184,0.1)" }}>
                <th style={{ textAlign: "left", fontWeight: 500, padding: "8px 12px 10px 0" }}>Offer</th>
                <th style={{ textAlign: "left", fontWeight: 500, padding: "8px 12px 10px 0" }}>Latest event</th>
                <th style={{ textAlign: "left", fontWeight: 500, padding: "8px 12px 10px 0" }}>Detail</th>
                <th style={{ textAlign: "left", fontWeight: 500, padding: "8px 0 10px" }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {offerRows.map((row) => {
                const st = STATUS_COLOR[row.lastStatus] || { bg: "rgba(148,163,184,0.15)", text: "#94a3b8", ring: "rgba(148,163,184,0.3)" };
                return (
                  <tr key={row.id} className="table-row" style={{ borderBottom: "1px solid rgba(30,41,59,0.5)" }}>
                    <td style={{ padding: "12px 12px 12px 0", color: "#cbd5e1", fontWeight: 500 }}>#{row.id}</td>
                    <td style={{ padding: "12px 12px 12px 0" }}>
                      <span style={{ fontSize: 12, padding: "4px 10px", borderRadius: 99, fontWeight: 500, background: st.bg, color: st.text, border: `1px solid ${st.ring}` }}>
                        {row.lastEvent.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td style={{ padding: "12px 12px 12px 0", color: "#94a3b8", maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.lastDetails}</td>
                    <td style={{ padding: "12px 0", color: "#475569", fontSize: 12 }}>{new Date(row.timestamp).toLocaleTimeString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function GuardrailsDetail() {
  const rows = [
    { label: "Daily budget cap", value: "₹10,000", detail: "The agent can spend at most this much per day, total, across all auto-approved offers." },
    { label: "Max discount", value: "20%", detail: "No single offer can discount a product by more than this — a hard ceiling in the policy engine, never decided by the LLM." },
    { label: "Offer frequency", value: "3 / customer / day", detail: "Stops the agent from spamming the same customer with repeated offers." },
    { label: "Human approval threshold", value: "₹1000", detail: "Any offer above this amount is queued for a human to approve or reject, even if every other rule passes." },
  ];
  return (
    <div style={s.card}>
      <h2 style={{ color: "#fff", fontWeight: 600, fontSize: 14, margin: "0 0 4px" }}>Safety guardrails</h2>
      <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 20px" }}>
        Enforced in plain, deterministic code — never by the LLM. This is what keeps every transaction bounded and explainable.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map((r) => (
          <div key={r.label} className="glow-card" style={{ background: "rgba(2,6,23,0.55)", border: "1px solid rgba(148,163,184,0.08)", borderRadius: 12, padding: 14, display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
            <div>
              <p style={{ color: "#e2e8f0", fontWeight: 500, fontSize: 14, margin: 0 }}>{r.label}</p>
              <p style={{ color: "#64748b", fontSize: 12, margin: "3px 0 0", maxWidth: 480 }}>{r.detail}</p>
            </div>
            <p style={{ color: "#a78bfa", fontWeight: 600, fontSize: 18, margin: 0, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{r.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const bumpRefresh = () => setRefreshKey((k) => k + 1);

  const titles = {
    dashboard: ["Command center", "Live view of every decision the agent makes."],
    audit: ["Audit log", "The full, unfiltered trail of everything the agent has done."],
    history: ["Offer history", "Every offer the agent has made, and how it was resolved."],
    guardrails: ["Guardrails", "The bounds the agent is not allowed to cross."],
  };

  return (
    <div className="page-fade" style={s.page}>
      <GlobalStyles />
      <AmbientBackground />
      <Sidebar tab={tab} setTab={setTab} />
      <main style={s.main}>
        <TopBar title={titles[tab][0]} subtitle={titles[tab][1]} onRefresh={bumpRefresh} />

        {tab === "dashboard" && (
          <>
            <GuardrailsRow />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, alignItems: "start" }}>
              <LiveFeed limit={8} tall maxHeight={420} />
              <PendingApprovals refreshKey={refreshKey} bumpRefresh={bumpRefresh} />
              <TriggerDemoPanel bumpRefresh={bumpRefresh} />
            </div>
            <OfferHistoryTable refreshKey={refreshKey} />
            <RecentPaymentLinks refreshKey={refreshKey} />
          </>
        )}

        {tab === "audit" && <LiveFeed limit={100} tall />}
        {tab === "history" && <OfferHistoryTable refreshKey={refreshKey} full />}
        {tab === "guardrails" && <GuardrailsDetail />}
      </main>
    </div>
  );
}