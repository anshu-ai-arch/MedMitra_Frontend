import { useState } from "react";

const API = "http://127.0.0.1:8000/predict";

export default function App() {
  const [symptoms, setSymptoms] = useState("");
  const [tags, setTags] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeNav, setActiveNav] = useState("Home");

  const addTag = (e) => {
    if (e.key === "Enter" && symptoms.trim()) {
      setTags([...tags, symptoms.trim()]);
      setSymptoms("");
    }
  };

  const removeTag = (i) => setTags(tags.filter((_, idx) => idx !== i));

  const analyze = async () => {
    const query = tags.join(", ") || symptoms;
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: query }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch {
      setError("Cannot connect to backend! Make sure uvicorn is running.");
    }
    setLoading(false);
  };

  const navItems = ["Home", "Find Medicine", "Nearby Pharmacies", "Health Tips", "User Profile"];

  return (
    <div style={s.root}>
      {/* TOP NAV */}
      <nav style={s.nav}>
        <div style={s.navBrand}>
          <div style={s.navLogo}>✚</div>
          <div>
            <div style={s.navTitle}>Medmitra</div>
            <div style={s.navSub}>Smart Healthcare & Drug Recommendation</div>
          </div>
        </div>
        <div style={s.navLinks}>
          {navItems.map(n => (
            <button key={n} style={activeNav===n ? s.navLinkActive : s.navLink}
              onClick={() => setActiveNav(n)}>{n}</button>
          ))}
        </div>
      </nav>

      {/* HERO */}
      <div style={s.hero}>
        <div style={s.heroText}>From symptoms to safe decisions</div>
        <div style={s.heroSub}>— instantly</div>
      </div>

      {/* MAIN 3-COLUMN LAYOUT */}
      <div style={s.main}>

        {/* LEFT PANEL */}
        <div style={s.left}>
          {/* Search */}
          <div style={s.searchBox}>
            <input
              style={s.searchInput}
              placeholder="Enter your symptoms..."
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
              onKeyDown={addTag}
            />
            <div style={s.tagRow}>
              {tags.map((t, i) => (
                <span key={i} style={s.tag}>
                  🔹 {t}
                  <span style={s.tagX} onClick={() => removeTag(i)}>×</span>
                </span>
              ))}
            </div>
            <div style={s.hintText}>Press Enter to add symptom as tag</div>
            <button style={loading ? s.btnDisabled : s.btnAnalyze}
              onClick={analyze} disabled={loading}>
              {loading ? "⏳ Analyzing..." : "🔍 Analyze Symptoms"}
            </button>
          </div>

          {/* Location */}
          <div style={s.locBox}>
            <div style={s.locRow}>📍 <span style={s.locText}>New Delhi, India</span></div>
            <div style={s.locRow}>📡 <span style={s.locLink}>Use Current Location</span></div>
          </div>

          {/* Acceptance Stats */}
          <div style={s.statsBox}>
            <div style={s.statsTitle}>📊 Medicine Acceptance</div>
            <div style={s.starRow}>⭐⭐⭐⭐⭐ <b style={{marginLeft:6}}>1,240</b></div>
            {[["Positive Reviews","82%",0.82],
              ["Effective","85%",0.85],
              ["Trusted","92%",0.92]].map(([label,pct,val])=>(
              <div key={label} style={s.statRow}>
                <span style={s.statLabel}>{label}</span>
                <div style={s.statBarBg}>
                  <div style={{...s.statBarFill, width:`${val*100}%`}}/>
                </div>
                <span style={s.statPct}>{pct}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER PANEL */}
        <div style={s.center}>
          {error && <div style={s.errorBox}>⚠️ {error}</div>}

          {!result && !error && (
            <div style={s.placeholder}>
              <div style={s.placeholderIcon}>🏥</div>
              <div style={s.placeholderText}>Enter your symptoms and click Analyze</div>
              <div style={s.placeholderSub}>AI will predict condition and recommend medicines</div>
            </div>
          )}

          {result?.red_flag && (
            <div style={s.redFlag}>
              <div style={s.redFlagTitle}>🚨 EMERGENCY ALERT</div>
              <div style={s.redFlagMsg}>{result.message}</div>
              <button style={s.callBtn}>📞 Call Now +91 1800-123-456</button>
            </div>
          )}

          {result && !result.red_flag && (
            <>
              {/* Condition Card */}
              <div style={s.condCard}>
                <div style={s.condHeader}>
                  <span style={s.condWarning}>⚠️ Possible Condition:</span>
                  <span style={s.condConf}>
                    Confidence: <b style={s.confNum}>{result.conditions[0].confidence}%</b>
                  </span>
                </div>
                <div style={s.condName}>{result.conditions[0].name}</div>
                <div style={s.condOthers}>
                  {result.conditions.slice(1).map((c,i) => (
                    <span key={i} style={s.condOtherTag}>{c.name} {c.confidence}%</span>
                  ))}
                </div>
              </div>

              {/* Medicines Table */}
              <div style={s.medCard}>
                <div style={s.medTitle}>💊 Recommended Medicines</div>
                <table style={s.table}>
                  <thead>
                    <tr>
                      <th style={s.th}>Medicine</th>
                      <th style={s.th}>Acceptance</th>
                      <th style={s.th}>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.top_drugs.map((d, i) => (
                      <tr key={i} style={i%2===0?s.trEven:s.trOdd}>
                        <td style={s.td}>💊 {d.name}</td>
                        <td style={s.td}>
                          <div style={s.medBarRow}>
                            <div style={s.medBarBg}>
                              <div style={{...s.medBarFill,width:`${d.acceptance}%`}}/>
                            </div>
                            <span>{d.acceptance}%</span>
                          </div>
                        </td>
                        <td style={s.td}>₹{20 + i*30 + Math.floor(d.acceptance/10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button style={s.prescBtn}>📋 Get Prescription</button>
              </div>

              {/* Health Tips */}
              <div style={s.tipsCard}>
                <div style={s.tipsHeader}>
                  <span style={s.tipsTitle}>💡 Health Tips</span>
                  <span style={s.tipsViewAll}>View All →</span>
                </div>
                {["💧 Drink Plenty of Water",
                  "😴 Get Rest & Stay Warm",
                  "💊 Take Medicine on Time",
                  "🏥 Consult doctor if no improvement"].map((tip,i)=>(
                  <div key={i} style={s.tip}>✔ {tip.slice(2)}</div>
                ))}
              </div>
            </>
          )}

          {/* Footer Bar */}
          <div style={s.footerBar}>
            <span>🔒 Secure & Private</span>
            <span>🤖 AI Powered</span>
            <span>✅ Fast & Accurate</span>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={s.right}>
          {/* Map */}
          <div style={s.mapBox}>
            <div style={s.mapTitle}>📍 Nearest Medical Stores</div>
            <div style={s.mapPlaceholder}>
              <div style={s.mapEmoji}>🗺️</div>
              <div style={s.mapText}>Map View</div>
              <div style={s.mapDots}>
                <span style={s.mapDot}>📍</span>
                <span style={{...s.mapDot,left:"45%",top:"40%"}}>📍</span>
                <span style={{...s.mapDot,left:"65%",top:"60%"}}>📍</span>
              </div>
            </div>
          </div>

          {/* Pharmacies */}
          <div style={s.pharmacyBox}>
            {[["MedPlus Pharmacy","0.8 km","4.8"],
              ["HealthCare Mart","1.1 km","4.5"],
              ["City Medical Hall","1.5 km","4.2"]].map(([name,dist,rating])=>(
              <div key={name} style={s.pharmacyRow}>
                <div style={s.pharmacyIcon}>✚</div>
                <div style={s.pharmacyInfo}>
                  <div style={s.pharmacyName}>{name}</div>
                  <div style={s.pharmacyMeta}>
                    {dist} · <span style={s.openTag}>Open</span> · ⭐{rating}
                  </div>
                </div>
                <button style={s.dirBtn}>Directions</button>
              </div>
            ))}
          </div>

          {/* Emergency */}
          <div style={s.emergencyBox}>
            <div style={s.emergencyTitle}>🚨 Emergency</div>
            <div style={s.emergencyNum}>📞 Call Now +91 1800-123-456</div>
            <button style={s.emergencyBtn}>📞 Call Now</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const s = {
  root: { fontFamily: "'Segoe UI', sans-serif", background: "#f0f4f8", minHeight: "100vh" },
  nav: { background: "white", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 24px", boxShadow: "0 2px 8px rgba(0,0,0,0.08)", position: "sticky", top: 0, zIndex: 100 },
  navBrand: { display: "flex", alignItems: "center", gap: 10 },
  navLogo: { background: "#0d7a6e", color: "white", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: "bold" },
  navTitle: { fontWeight: "bold", fontSize: 16, color: "#1a2030" },
  navSub: { fontSize: 10, color: "#888" },
  navLinks: { display: "flex", gap: 4 },
  navLink: { background: "none", border: "none", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 13, color: "#555" },
  navLinkActive: { background: "#e8f5f3", border: "none", padding: "6px 12px", borderRadius: 6, cursor: "pointer", fontSize: 13, color: "#0d7a6e", fontWeight: "bold" },
  hero: { background: "linear-gradient(135deg, #0d7a6e, #1a4f8a)", color: "white", textAlign: "center", padding: "20px" },
  heroText: { fontSize: 22, fontWeight: "bold" },
  heroSub: { fontSize: 18, opacity: 0.85 },
  main: { display: "flex", gap: 16, padding: "16px", maxWidth: 1200, margin: "0 auto" },
  left: { width: 220, flexShrink: 0, display: "flex", flexDirection: "column", gap: 12 },
  center: { flex: 1, display: "flex", flexDirection: "column", gap: 12 },
  right: { width: 220, flexShrink: 0, display: "flex", flexDirection: "column", gap: 12 },
  searchBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  searchInput: { width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd", fontSize: 13, boxSizing: "border-box", outline: "none" },
  tagRow: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: { background: "#e8f5f3", color: "#0d7a6e", borderRadius: 20, padding: "3px 10px", fontSize: 12, display: "flex", alignItems: "center", gap: 4 },
  tagX: { cursor: "pointer", fontWeight: "bold", color: "#888" },
  hintText: { fontSize: 10, color: "#aaa", marginTop: 4 },
  btnAnalyze: { marginTop: 10, width: "100%", padding: "10px", background: "#0d7a6e", color: "white", border: "none", borderRadius: 8, fontSize: 14, fontWeight: "bold", cursor: "pointer" },
  btnDisabled: { marginTop: 10, width: "100%", padding: "10px", background: "#aaa", color: "white", border: "none", borderRadius: 8, fontSize: 14, cursor: "not-allowed" },
  locBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  locRow: { fontSize: 13, color: "#555", marginBottom: 6 },
  locText: { color: "#333" },
  locLink: { color: "#0d7a6e", cursor: "pointer", textDecoration: "underline" },
  statsBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  statsTitle: { fontWeight: "bold", fontSize: 13, marginBottom: 8, color: "#1a2030" },
  starRow: { fontSize: 13, color: "#f5a623", marginBottom: 8 },
  statRow: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6 },
  statLabel: { fontSize: 11, color: "#555", width: 90 },
  statBarBg: { flex: 1, background: "#eee", borderRadius: 4, height: 6 },
  statBarFill: { height: "100%", background: "#0d7a6e", borderRadius: 4 },
  statPct: { fontSize: 11, color: "#333", width: 32 },
  errorBox: { background: "#fff3cd", border: "1px solid #ffc107", borderRadius: 10, padding: 14, color: "#856404", fontSize: 13 },
  placeholder: { background: "white", borderRadius: 12, padding: 40, textAlign: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  placeholderIcon: { fontSize: 48, marginBottom: 12 },
  placeholderText: { fontSize: 16, fontWeight: "bold", color: "#333" },
  placeholderSub: { fontSize: 13, color: "#888", marginTop: 6 },
  redFlag: { background: "#ffe0e0", border: "2px solid #e63946", borderRadius: 12, padding: 20, textAlign: "center" },
  redFlagTitle: { fontSize: 20, fontWeight: "bold", color: "#c00" },
  redFlagMsg: { fontSize: 14, color: "#c00", margin: "10px 0" },
  callBtn: { background: "#e63946", color: "white", border: "none", borderRadius: 8, padding: "10px 20px", cursor: "pointer", fontWeight: "bold" },
  condCard: { background: "white", borderRadius: 12, padding: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  condHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  condWarning: { fontSize: 13, color: "#e6a817", fontWeight: "bold" },
  condConf: { fontSize: 13, color: "#555" },
  confNum: { color: "#0d7a6e", fontSize: 16 },
  condName: { fontSize: 22, fontWeight: "bold", color: "#1a2030", marginBottom: 8 },
  condOthers: { display: "flex", gap: 8, flexWrap: "wrap" },
  condOtherTag: { background: "#f0f4f8", color: "#555", borderRadius: 20, padding: "3px 10px", fontSize: 12 },
  medCard: { background: "white", borderRadius: 12, padding: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  medTitle: { fontWeight: "bold", fontSize: 15, marginBottom: 12, color: "#1a2030" },
  table: { width: "100%", borderCollapse: "collapse", marginBottom: 12 },
  th: { padding: "8px 10px", textAlign: "left", fontSize: 12, color: "#888", borderBottom: "1px solid #eee" },
  trEven: { background: "white" },
  trOdd: { background: "#f9f9f9" },
  td: { padding: "10px", fontSize: 13, color: "#333" },
  medBarRow: { display: "flex", alignItems: "center", gap: 8 },
  medBarBg: { width: 60, background: "#eee", borderRadius: 4, height: 6 },
  medBarFill: { height: "100%", background: "#0d7a6e", borderRadius: 4 },
  prescBtn: { width: "100%", padding: 10, background: "#0d7a6e", color: "white", border: "none", borderRadius: 8, fontSize: 14, fontWeight: "bold", cursor: "pointer" },
  tipsCard: { background: "white", borderRadius: 12, padding: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  tipsHeader: { display: "flex", justifyContent: "space-between", marginBottom: 10 },
  tipsTitle: { fontWeight: "bold", fontSize: 14, color: "#1a2030" },
  tipsViewAll: { fontSize: 12, color: "#0d7a6e", cursor: "pointer" },
  tip: { fontSize: 13, color: "#555", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 },
  footerBar: { background: "white", borderRadius: 12, padding: "10px 20px", display: "flex", justifyContent: "space-around", fontSize: 12, color: "#888", boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  mapBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  mapTitle: { fontWeight: "bold", fontSize: 13, marginBottom: 8, color: "#1a2030" },
  mapPlaceholder: { background: "#e8f0fe", borderRadius: 8, height: 120, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", position: "relative", overflow: "hidden" },
  mapEmoji: { fontSize: 36 },
  mapText: { fontSize: 12, color: "#555" },
  mapDots: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  mapDot: { position: "absolute", fontSize: 16, left: "30%", top: "25%" },
  pharmacyBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)", display: "flex", flexDirection: "column", gap: 10 },
  pharmacyRow: { display: "flex", alignItems: "center", gap: 8 },
  pharmacyIcon: { background: "#e8f5f3", color: "#0d7a6e", borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: 12, flexShrink: 0 },
  pharmacyInfo: { flex: 1 },
  pharmacyName: { fontSize: 12, fontWeight: "bold", color: "#1a2030" },
  pharmacyMeta: { fontSize: 10, color: "#888" },
  openTag: { color: "#0d7a6e" },
  dirBtn: { background: "#e8f5f3", color: "#0d7a6e", border: "none", borderRadius: 6, padding: "4px 8px", fontSize: 10, cursor: "pointer", fontWeight: "bold" },
  emergencyBox: { background: "#fff0f0", border: "1px solid #ffcdd2", borderRadius: 12, padding: 14, textAlign: "center" },
  emergencyTitle: { fontWeight: "bold", color: "#c00", fontSize: 14, marginBottom: 6 },
  emergencyNum: { fontSize: 12, color: "#555", marginBottom: 8 },
  emergencyBtn: { background: "#e63946", color: "white", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontWeight: "bold", fontSize: 13, width: "100%" },
};