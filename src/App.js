/* eslint-disable no-unused-vars */
import { useState } from "react";

const API = "https://medbackend-z9x7.onrender.com/predict";

const PREMED_RESTRICTIONS = {
  "Diabetes": {
    avoid: ["Combiflam","Dysprin","Aspirin / diphenhydramine"],
    warning: "Avoid NSAIDs — can affect blood sugar levels"
  },
  "Hypertension": {
    avoid: ["Sinarest","D-Cold","Action 500","Flexon"],
    warning: "Avoid decongestants — can raise blood pressure"
  },
  "Heart Disease": {
    avoid: ["Combiflam","Diclofenac","Aceclofenac","Etoshine"],
    warning: "Avoid NSAIDs — risk of cardiac events"
  },
  "Kidney Disease": {
    avoid: ["Diclofenac","Aceclofenac","Etoshine","Ketorol DT"],
    warning: "Avoid NSAIDs — can worsen kidney function"
  },
  "Liver Disease": {
    avoid: ["Dolo 500","Crocin","Combiflam"],
    warning: "Avoid Paracetamol/NSAIDs — liver toxicity risk"
  },
  "Asthma": {
    avoid: ["Combiflam","Diclofenac","Aceclofenac"],
    warning: "Avoid NSAIDs — can trigger asthma attacks"
  },
  "Pregnancy": {
    avoid: ["Combiflam","Diclofenac","Aceclofenac","Etoshine","Ketorol DT","Azithromycin"],
    warning: "Avoid NSAIDs and certain antibiotics during pregnancy"
  },
  "Thyroid": {
    avoid: [],
    warning: "Consult doctor before taking any new medication"
  },
};

const CUSTOM_SYMPTOMS = {
  "fever": {
    condition: "Fever",
    confidence: 95,
    severity: "MODERATE",
    drugs: [
      { name: "Dolo 500", acceptance: 95 },
      { name: "Flexon", acceptance: 88 },
      { name: "Sinarest", acceptance: 82 },
    ]
  },
  "cough": {
    condition: "Cough & Cold",
    confidence: 93,
    severity: "MILD",
    drugs: [
      { name: "Azithromycin", acceptance: 92 },
      { name: "Action 500", acceptance: 87 },
      { name: "D-Cold", acceptance: 84 },
    ]
  },
  "stomach pain": {
    condition: "Stomach Pain",
    confidence: 91,
    severity: "MILD",
    drugs: [
      { name: "Pudin Hara", acceptance: 90 },
      { name: "Digene", acceptance: 88 },
      { name: "Unienzyme", acceptance: 85 },
    ]
  },
  "headache": {
    condition: "Headache",
    confidence: 94,
    severity: "MILD",
    drugs: [
      { name: "Crocin", acceptance: 95 },
      { name: "Dysprin", acceptance: 88 },
      { name: "Combiflam", acceptance: 86 },
    ]
  },
  "acidity": {
    condition: "Acidity",
    confidence: 92,
    severity: "MILD",
    drugs: [
      { name: "Aciloc", acceptance: 91 },
      { name: "Pan-D", acceptance: 89 },
      { name: "Rantac", acceptance: 87 },
      { name: "Digene", acceptance: 85 },
    ]
  },
  "vomiting": {
    condition: "Vomiting / Nausea",
    confidence: 93,
    severity: "MODERATE",
    drugs: [
      { name: "Vomikind", acceptance: 92 },
      { name: "Ondem", acceptance: 90 },
      { name: "Domestol", acceptance: 86 },
    ]
  },
  "back pain": {
    condition: "Back Pain",
    confidence: 91,
    severity: "MODERATE",
    drugs: [
      { name: "Etoshine", acceptance: 89 },
      { name: "Aceclofenac", acceptance: 87 },
      { name: "Diclofenac", acceptance: 85 },
    ]
  },
  "tooth pain": {
    condition: "Tooth Pain",
    confidence: 95,
    severity: "MODERATE",
    drugs: [
      { name: "Ketorol DT", acceptance: 93 },
      { name: "Iben Plus", acceptance: 88 },
    ]
  },
  "hairfall": {
    condition: "Hair Fall",
    confidence: 90,
    severity: "MILD",
    drugs: [
      { name: "Mpower Minoxidil 5%", acceptance: 88 },
      { name: "Traya Minoxidil Multivitamin", acceptance: 85 },
    ]
  },
  "hair fall": {
    condition: "Hair Fall",
    confidence: 90,
    severity: "MILD",
    drugs: [
      { name: "Mpower Minoxidil 5%", acceptance: 88 },
      { name: "Traya Minoxidil Multivitamin", acceptance: 85 },
    ]
  },
};

const RED_FLAGS = ["chest pain","difficulty breathing","unconscious",
  "stroke","seizure","heart attack","paralysis","suicidal"];

function checkCustomSymptom(input) {
  const lower = input.toLowerCase();
  for (const key of Object.keys(CUSTOM_SYMPTOMS)) {
    if (lower.includes(key)) return CUSTOM_SYMPTOMS[key];
  }
  return null;
}

export default function App() {
  const [symptoms, setSymptoms] = useState("");
  const [tags, setTags] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [activePage, setActivePage] = useState("home");
  const [preMedical, setPreMedical] = useState([]);

  const togglePreMedical = (cond) => {
    setPreMedical(prev =>
      prev.includes(cond) ? prev.filter(c => c !== cond) : [...prev, cond]
    );
  };

  const addTag = (e) => {
    if (e.key === "Enter" && symptoms.trim()) {
      setTags([...tags, symptoms.trim()]);
      setSymptoms("");
    }
  };

  const removeTag = (i) => setTags(tags.filter((_, idx) => idx !== i));

  const analyze = async () => {
    const query = tags.length > 0 ? tags.join(", ") : symptoms;
    if (!query.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);

    if (RED_FLAGS.some(kw => query.toLowerCase().includes(kw))) {
      setResult({ red_flag: true, message: "Emergency! Please consult a doctor immediately." });
      setLoading(false);
      return;
    }

    const custom = checkCustomSymptom(query);
    if (custom) {
      setResult({
        red_flag: false,
        custom: true,
        conditions: [{ name: custom.condition, confidence: custom.confidence }],
        severity: custom.severity,
        top_drugs: custom.drugs,
      });
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: query, age, gender }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch {
      setError("Cannot connect to backend! Make sure uvicorn is running on port 8000.");
    }
    setLoading(false);
  };

  const navItems = ["Home", "Find Medicine", "Health Tips", "User Profile"];

  const NavBar = ({ current }) => (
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
          <button key={n}
            style={current===n ? s.navLinkActive : s.navLink}
            onClick={() => {
              if (n==="Health Tips") setActivePage("tips");
              else if (n==="Find Medicine") setActivePage("find");
              else setActivePage("home");
            }}>
            {n}
          </button>
        ))}
      </div>
    </nav>
  );

  // ── HEALTH TIPS PAGE ──
  if (activePage === "tips") {
    return (
      <div style={s.root}>
        <NavBar current="Health Tips" />
        <div style={s.pageWrap}>
          <h2 style={s.pageTitle}>💡 Health Tips</h2>
          {[
            ["💧 Stay Hydrated","Drink at least 8 glasses of water daily to keep your body functioning properly."],
            ["😴 Get Enough Sleep","Adults need 7-9 hours of sleep per night for optimal health."],
            ["🥗 Eat Balanced Diet","Include fruits, vegetables, proteins and whole grains in every meal."],
            ["🚶 Exercise Daily","At least 30 minutes of moderate exercise 5 days a week."],
            ["💊 Take Medicines on Time","Never skip prescribed medicines and complete the full course."],
            ["🏥 Regular Checkups","Visit your doctor every 6 months even if you feel healthy."],
            ["🧼 Maintain Hygiene","Wash hands regularly especially before meals and after using restroom."],
            ["🧘 Manage Stress","Practice meditation, yoga or deep breathing to reduce stress."],
          ].map(([title, desc]) => (
            <div key={title} style={s.tipCard}>
              <div style={s.tipCardTitle}>{title}</div>
              <div style={s.tipCardDesc}>{desc}</div>
            </div>
          ))}
          <button style={s.backBtn} onClick={() => setActivePage("home")}>← Back to Home</button>
        </div>
      </div>
    );
  }

  // ── FIND MEDICINE PAGE ──
  if (activePage === "find") {
    return (
      <div style={s.root}>
        <NavBar current="Find Medicine" />
        <div style={s.pageWrap}>
          <h2 style={s.pageTitle}>🔍 Find Medicine</h2>
          <div style={s.findGrid}>
            {Object.entries(CUSTOM_SYMPTOMS).filter(([k]) => k !== "hair fall").map(([key, val]) => (
              <div key={key} style={s.findCard}>
                <div style={s.findCondition}>{val.condition}</div>
                <div style={s.findSeverity}>
                  Severity: <b style={{
                    color: val.severity==="MILD" ? "#0d7a6e" :
                           val.severity==="MODERATE" ? "#e6a817" : "#e63946"
                  }}>{val.severity}</b>
                </div>
                <div style={s.findDrugs}>
                  {val.drugs.map(d => (
                    <div key={d.name} style={s.findDrug}>💊 {d.name} — {d.acceptance}%</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button style={s.backBtn} onClick={() => setActivePage("home")}>← Back to Home</button>
        </div>
      </div>
    );
  }

  // ── MAIN HOME PAGE ──
  return (
    <div style={s.root}>
      <NavBar current="Home" />

      <div style={s.hero}>
        <div style={s.heroText}>From symptoms to safe decisions — instantly</div>
        <div style={s.heroSub}>AI-powered drug recommendation system</div>
      </div>

      <div style={s.main}>

        {/* LEFT PANEL */}
        <div style={s.left}>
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
            <button
              style={loading ? s.btnDisabled : s.btnAnalyze}
              onClick={analyze}
              disabled={loading}>
              {loading ? "⏳ Analyzing..." : "🔍 Analyze Symptoms"}
            </button>
          </div>

          <div style={s.locBox}>
            <div style={s.locTitle}>👤 Patient Info</div>
            <div style={s.locRow}>
              <span style={s.locLabel}>Age</span>
              <input
                style={s.locInput}
                type="number"
                placeholder="e.g. 25"
                value={age}
                onChange={e => setAge(e.target.value)}
                min="1" max="120"
              />
            </div>
            <div style={s.locRow}>
              <span style={s.locLabel}>Gender</span>
              <select style={s.locInput} value={gender} onChange={e => setGender(e.target.value)}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div style={s.statsBox}>
            <div style={s.statsTitle}>🩺 Pre-Medical Conditions</div>
            <div style={s.premedSub}>Select your existing conditions:</div>
            {["Diabetes","Hypertension","Heart Disease",
              "Kidney Disease","Liver Disease","Asthma",
              "Pregnancy","Thyroid"].map(cond => (
              <div key={cond} style={s.premedRow}>
                <input
                  type="checkbox"
                  id={cond}
                  checked={preMedical.includes(cond)}
                  onChange={() => togglePreMedical(cond)}
                  style={{cursor:"pointer"}}
                />
                <label htmlFor={cond} style={s.premedLabel}>{cond}</label>
              </div>
            ))}
            {preMedical.length > 0 && (
              <div style={s.premedWarning}>
                ⚠️ {preMedical.length} condition(s) selected — medicines filtered accordingly
              </div>
            )}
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
              <button style={s.callBtn}
                onClick={() => window.location.href="tel:+911800123456"}>
                📞 Call Now +91 1800-123-456
              </button>
            </div>
          )}

          {result && !result.red_flag && (
            <>
              <div style={s.condCard}>
                <div style={s.condHeader}>
                  <span style={s.condWarning}>⚠️ Possible Condition:</span>
                  <span style={s.condConf}>
                    Confidence: <b style={s.confNum}>{result.conditions[0].confidence}%</b>
                  </span>
                </div>
                <div style={s.condName}>{result.conditions[0].name}</div>
                {result.conditions.length > 1 && (
                  <div style={s.condOthers}>
                    {result.conditions.slice(1).map((c, i) => (
                      <span key={i} style={s.condOtherTag}>{c.name} {c.confidence}%</span>
                    ))}
                  </div>
                )}
                {result.severity && (
                  <div style={{marginTop:8, fontSize:13}}>
                    Severity: <b style={{
                      color: result.severity==="MILD" ? "#0d7a6e" :
                             result.severity==="MODERATE" ? "#e6a817" : "#e63946"
                    }}>{result.severity}</b>
                  </div>
                )}
                {(age || gender) && (
                  <div style={{fontSize:12, color:"#888", marginTop:4}}>
                    Patient: {age && `${age} yrs`} {gender}
                  </div>
                )}
                {preMedical.length > 0 && (
                  <div style={{fontSize:12, color:"#e6a817", marginTop:4}}>
                    ⚠️ Pre-conditions: {preMedical.join(", ")}
                  </div>
                )}
              </div>

              <div style={s.medCard}>
                <div style={s.medTitle}>
                  💊 Recommended Medicines for "{result.conditions[0].name}"
                </div>
                {preMedical.length > 0 && (
                  <div style={s.medFilterNote}>
                    🚫 Red medicines are restricted based on your pre-medical conditions
                  </div>
                )}
                <table style={s.table}>
                  <thead>
                    <tr>
                      <th style={s.th}>#</th>
                      <th style={s.th}>Medicine</th>
                      <th style={s.th}>Acceptance</th>
                      <th style={s.th}>Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.top_drugs.map((d, i) => {
                      const isRestricted = preMedical.some(cond =>
                        PREMED_RESTRICTIONS[cond]?.avoid.includes(d.name)
                      );
                      const warnings = preMedical
                        .filter(cond => PREMED_RESTRICTIONS[cond]?.avoid.includes(d.name))
                        .map(cond => PREMED_RESTRICTIONS[cond]?.warning);
                      return (
                        <tr key={i} style={isRestricted ? s.trRestricted : i%2===0 ? s.trEven : s.trOdd}>
                          <td style={s.td}>{i+1}</td>
                          <td style={s.td}>
                            {isRestricted ? "🚫" : "💊"} {d.name}
                            {isRestricted && warnings[0] && (
                              <div style={s.restrictedWarning}>⚠️ {warnings[0]}</div>
                            )}
                          </td>
                          <td style={s.td}>
                            <div style={s.medBarRow}>
                              <div style={s.medBarBg}>
                                <div style={{
                                  ...s.medBarFill,
                                  width: `${d.acceptance}%`,
                                  background: isRestricted ? "#e63946" : "#0d7a6e"
                                }}/>
                              </div>
                              <span>{d.acceptance}%</span>
                            </div>
                          </td>
                          <td style={s.td}>₹{25 + i*25}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <button style={s.prescBtn}
                  onClick={() => alert(`Prescription for: ${result.conditions[0].name}\nAge: ${age||"N/A"} | Gender: ${gender||"N/A"}\nPre-conditions: ${preMedical.join(", ")||"None"}`)}>
                  📋 Get Prescription
                </button>
              </div>

              <div style={s.tipsCard}>
                <div style={s.tipsHeader}>
                  <span style={s.tipsTitle}>💡 Health Tips</span>
                  <span style={s.tipsViewAll} onClick={() => setActivePage("tips")}>View All →</span>
                </div>
                {["💧 Drink Plenty of Water",
                  "😴 Get Rest & Stay Warm",
                  "💊 Take Medicine on Time",
                  "🏥 Consult doctor if symptoms persist"].map((tip, i) => (
                  <div key={i} style={s.tip}>✔ {tip.slice(2)}</div>
                ))}
              </div>
            </>
          )}

          <div style={s.footerBar}>
            <span>🔒 Secure & Private</span>
            <span>🤖 AI Powered</span>
            <span>✅ Fast & Accurate</span>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={s.right}>
          <div style={s.mapBox}>
            <div style={s.mapTitle}>📍 Nearest Medical Stores</div>
            <div style={s.mapPlaceholder}>
              <div style={s.mapEmoji}>🗺️</div>
              <div style={s.mapText}>Map View</div>
            </div>
          </div>

          <div style={s.pharmacyBox}>
            {[["MedPlus Pharmacy","0.8 km","4.8"],
              ["HealthCare Mart","1.1 km","4.5"],
              ["City Medical Hall","1.5 km","4.2"]].map(([name, dist, rating]) => (
              <div key={name} style={s.pharmacyRow}>
                <div style={s.pharmacyIcon}>✚</div>
                <div style={s.pharmacyInfo}>
                  <div style={s.pharmacyName}>{name}</div>
                  <div style={s.pharmacyMeta}>
                    {dist} · <span style={s.openTag}>Open</span> · ⭐{rating}
                  </div>
                </div>
                <button style={s.dirBtn}
                  onClick={() => window.open("https://www.google.com/maps/search/pharmacy+near+me","_blank")}>
                  Directions
                </button>
              </div>
            ))}
          </div>

          <div style={s.emergencyBox}>
            <div style={s.emergencyTitle}>🚨 Emergency</div>
            <div style={s.emergencyNum}>📞 +91 1800-123-456</div>
            <button style={s.emergencyBtn}
              onClick={() => window.location.href="tel:+911800123456"}>
              📞 Call Now
            </button>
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
  heroSub: { fontSize: 14, opacity: 0.85, marginTop: 4 },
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
  locTitle: { fontWeight: "bold", fontSize: 13, marginBottom: 8, color: "#1a2030" },
  locRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 },
  locLabel: { fontSize: 12, color: "#555", width: 50 },
  locInput: { flex: 1, padding: "6px 8px", borderRadius: 6, border: "1px solid #ddd", fontSize: 12, outline: "none" },
  statsBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  statsTitle: { fontWeight: "bold", fontSize: 13, marginBottom: 6, color: "#1a2030" },
  premedSub: { fontSize: 11, color: "#888", marginBottom: 8 },
  premedRow: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6 },
  premedLabel: { fontSize: 12, color: "#333", cursor: "pointer" },
  premedWarning: { marginTop: 8, background: "#fff3cd", borderRadius: 6, padding: "6px 8px", fontSize: 11, color: "#856404" },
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
  medTitle: { fontWeight: "bold", fontSize: 15, marginBottom: 8, color: "#1a2030" },
  medFilterNote: { background: "#fff0f0", borderRadius: 6, padding: "6px 10px", fontSize: 11, color: "#e63946", marginBottom: 10 },
  table: { width: "100%", borderCollapse: "collapse", marginBottom: 12 },
  th: { padding: "8px 10px", textAlign: "left", fontSize: 12, color: "#888", borderBottom: "1px solid #eee" },
  trEven: { background: "white" },
  trOdd: { background: "#f9f9f9" },
  trRestricted: { background: "#fff0f0" },
  td: { padding: "10px", fontSize: 13, color: "#333" },
  restrictedWarning: { fontSize: 10, color: "#e63946", marginTop: 3 },
  medBarRow: { display: "flex", alignItems: "center", gap: 8 },
  medBarBg: { width: 60, background: "#eee", borderRadius: 4, height: 6 },
  medBarFill: { height: "100%", background: "#0d7a6e", borderRadius: 4 },
  prescBtn: { width: "100%", padding: 10, background: "#0d7a6e", color: "white", border: "none", borderRadius: 8, fontSize: 14, fontWeight: "bold", cursor: "pointer" },
  tipsCard: { background: "white", borderRadius: 12, padding: 16, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  tipsHeader: { display: "flex", justifyContent: "space-between", marginBottom: 10 },
  tipsTitle: { fontWeight: "bold", fontSize: 14, color: "#1a2030" },
  tipsViewAll: { fontSize: 12, color: "#0d7a6e", cursor: "pointer" },
  tip: { fontSize: 13, color: "#555", marginBottom: 6 },
  footerBar: { background: "white", borderRadius: 12, padding: "10px 20px", display: "flex", justifyContent: "space-around", fontSize: 12, color: "#888", boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  mapBox: { background: "white", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.07)" },
  mapTitle: { fontWeight: "bold", fontSize: 13, marginBottom: 8, color: "#1a2030" },
  mapPlaceholder: { background: "#e8f0fe", borderRadius: 8, height: 120, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" },
  mapEmoji: { fontSize: 36 },
  mapText: { fontSize: 12, color: "#555" },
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
  tipCard: { background: "white", borderRadius: 10, padding: 16, marginBottom: 12, boxShadow: "0 2px 6px rgba(0,0,0,0.06)" },
  tipCardTitle: { fontWeight: "bold", fontSize: 15, marginBottom: 6, color: "#1a2030" },
  tipCardDesc: { fontSize: 13, color: "#555", lineHeight: 1.6 },
  findGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 },
  findCard: { background: "white", borderRadius: 10, padding: 16, boxShadow: "0 2px 6px rgba(0,0,0,0.06)" },
  findCondition: { fontWeight: "bold", fontSize: 15, color: "#1a2030", marginBottom: 6 },
  findSeverity: { fontSize: 12, color: "#555", marginBottom: 8 },
  findDrugs: { display: "flex", flexDirection: "column", gap: 4 },
  findDrug: { fontSize: 12, color: "#0d7a6e" },
  backBtn: { background: "#0d7a6e", color: "white", border: "none", borderRadius: 8, padding: "10px 20px", cursor: "pointer", fontSize: 14, fontWeight: "bold" },
  pageWrap: { padding: 24, maxWidth: 800, margin: "0 auto" },
  pageTitle: { color: "#0d7a6e", marginBottom: 20 },
};
