import { useState, useEffect, useRef } from "react";

const EXERCISES = [
  { id: "run", label: "Running", icon: "🏃", color: "#FF4757", cal: 10 },
  { id: "cycle", label: "Cycling", icon: "🚴", color: "#FFA502", cal: 7 },
  { id: "swim", label: "Swimming", icon: "🏊", color: "#1E90FF", cal: 8 },
  { id: "lift", label: "Weights", icon: "🏋️", color: "#2ED573", cal: 6 },
  { id: "yoga", label: "Yoga", icon: "🧘", color: "#A29BFE", cal: 4 },
  { id: "hiit", label: "HIIT", icon: "⚡", color: "#FF6B81", cal: 12 },
];

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function formatTime(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatDuration(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function getMondayIndex(date) {
  const d = new Date(date).getDay();
  return d === 0 ? 6 : d - 1;
}

function Ring({ pct, color, size = 200, stroke = 10, children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (Math.min(pct, 100) / 100) * circ;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)", position: "absolute" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1a1a2e" strokeWidth={stroke} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.5s ease", filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
}

export default function WorkoutTracker() {
  const [screen, setScreen] = useState("home");
  const [selected, setSelected] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [workouts, setWorkouts] = useState([
    { id: 1, exercise: EXERCISES[0], duration: 1820, date: new Date(Date.now() - 86400000 * 0.4) },
    { id: 2, exercise: EXERCISES[3], duration: 2700, date: new Date(Date.now() - 86400000 * 1.3) },
    { id: 3, exercise: EXERCISES[5], duration: 1200, date: new Date(Date.now() - 86400000 * 2.6) },
    { id: 4, exercise: EXERCISES[1], duration: 3600, date: new Date(Date.now() - 86400000 * 5) },
  ]);
  const intervalRef = useRef(null);
  const startRef = useRef(null);
  const pausedRef = useRef(0);

  useEffect(() => {
    if (isRunning && !isPaused) {
      startRef.current = Date.now() - pausedRef.current * 1000;
      intervalRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 500);
    } else clearInterval(intervalRef.current);
    return () => clearInterval(intervalRef.current);
  }, [isRunning, isPaused]);

  const startWorkout = (ex) => {
    setSelected(ex); setElapsed(0); pausedRef.current = 0;
    setIsRunning(true); setIsPaused(false); setScreen("active");
  };

  const togglePause = () => {
    if (isPaused) { setIsPaused(false); }
    else { pausedRef.current = elapsed; setIsPaused(true); }
  };

  const finish = () => {
    setIsRunning(false); setIsPaused(false);
    setWorkouts(prev => [{ id: Date.now(), exercise: selected, duration: elapsed, date: new Date() }, ...prev]);
    setScreen("summary");
  };

  const removeWorkout = (id) => {
    // Ask for confirmation to avoid accidental deletes
    if (typeof window !== "undefined") {
      if (!window.confirm("Remove this workout?")) return;
    }
    setWorkouts(prev => prev.filter(w => w.id !== id));
  };

  const totalTime = workouts.reduce((a, w) => a + w.duration, 0);
  const totalCal = workouts.reduce((a, w) => a + Math.round((w.duration / 60) * w.exercise.cal), 0);

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - getMondayIndex(now));
  weekStart.setHours(0, 0, 0, 0);
  const weekWorkouts = workouts.filter(w => new Date(w.date) >= weekStart);
  const weekData = Array(7).fill(0);
  weekWorkouts.forEach(w => { weekData[getMondayIndex(w.date)] += w.duration; });
  const maxDay = Math.max(...weekData, 1);
  const todayIdx = getMondayIndex(now);

  const bestByEx = {};
  workouts.forEach(w => {
    if (!bestByEx[w.exercise.id] || w.duration > bestByEx[w.exercise.id].duration)
      bestByEx[w.exercise.id] = w;
  });

  // ── ACTIVE ──────────────────────────────────────────
  if (screen === "active" && selected) {
    const ex = selected;
    const cal = Math.round((elapsed / 60) * ex.cal);
    return (
      <div style={{ minHeight: "100vh", background: "#0d0d1a", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif", gap: 0 }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0}`}</style>
        <div style={{ fontSize: 11, letterSpacing: 5, color: "#333", textTransform: "uppercase", marginBottom: 40, fontFamily: "'DM Sans'" }}>
          <span style={{ color: ex.color, animation: "pulse 1.5s infinite" }}>●</span> LIVE SESSION
        </div>
        <Ring pct={(elapsed / 3600) * 100} color={ex.color} size={240} stroke={12}>
          <div style={{ fontSize: 48, marginBottom: 4 }}>{ex.icon}</div>
          <div style={{ fontFamily: "'Bebas Neue'", fontSize: 58, color: ex.color, letterSpacing: 3, lineHeight: 1 }}>{formatTime(elapsed)}</div>
          <div style={{ fontSize: 10, letterSpacing: 3, color: "#555", textTransform: "uppercase", marginTop: 4 }}>{ex.label}</div>
        </Ring>
        <div style={{ fontFamily: "'Bebas Neue'", fontSize: 26, color: ex.color, letterSpacing: 3, marginTop: 20 }}>🔥 {cal} kcal</div>
        <div style={{ display: "flex", gap: 10, marginTop: 36 }}>
          {[
            { label: "Discard", action: () => { setIsRunning(false); setIsPaused(false); setScreen("home"); }, outline: false, ghost: true },
            { label: isPaused ? "▶ Resume" : "⏸ Pause", action: togglePause, outline: true },
            { label: "Finish ✓", action: finish, outline: false },
          ].map(b => (
            <button key={b.label} onClick={b.action} style={{
              padding: "13px 24px", borderRadius: 10, fontSize: 11, letterSpacing: 3,
              textTransform: "uppercase", fontFamily: "'DM Sans'", fontWeight: 700, cursor: "pointer",
              border: b.ghost ? "1px solid #1e1e3f" : b.outline ? `1.5px solid ${ex.color}` : "none",
              background: b.ghost ? "transparent" : b.outline ? "transparent" : `linear-gradient(135deg, ${ex.color}, ${ex.color}bb)`,
              color: b.ghost ? "#444" : b.outline ? ex.color : "#fff",
              boxShadow: !b.ghost && !b.outline ? `0 4px 20px ${ex.color}44` : "none",
            }}>{b.label}</button>
          ))}
        </div>
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
      </div>
    );
  }

  // ── SUMMARY ─────────────────────────────────────────
  if (screen === "summary" && workouts[0]) {
    const last = workouts[0];
    const ex = last.exercise;
    const cal = Math.round((last.duration / 60) * ex.cal);
    return (
      <div style={{ minHeight: "100vh", background: "#0d0d1a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Sans', sans-serif" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600;700&display=swap');*{box-sizing:border-box;margin:0;padding:0}@keyframes slideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}`}</style>
        <div style={{ background: "linear-gradient(135deg,#13132a,#0f0f20)", border: `1px solid ${ex.color}44`, borderRadius: 20, padding: "44px 36px", textAlign: "center", maxWidth: 360, width: "90%", boxShadow: `0 0 80px ${ex.color}22`, animation: "slideUp 0.4s ease" }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>🏆</div>
          <div style={{ fontSize: 10, letterSpacing: 5, color: "#444", textTransform: "uppercase" }}>Workout Complete</div>
          <div style={{ fontSize: 32, margin: "8px 0 2px" }}>{ex.icon}</div>
          <div style={{ fontFamily: "'Bebas Neue'", fontSize: 68, color: ex.color, letterSpacing: 4, lineHeight: 1 }}>{formatDuration(last.duration)}</div>
          <div style={{ fontSize: 11, color: "#555", letterSpacing: 3, textTransform: "uppercase", marginBottom: 24 }}>{ex.label}</div>
          <div style={{ display: "flex", gap: 24, justifyContent: "center", marginBottom: 32 }}>
            {[["🔥 " + cal, "Calories"], [workouts.length, "Sessions"], [formatDuration(totalTime), "Total Time"]].map(([v, l]) => (
              <div key={l} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: 26, color: ex.color }}>{v}</div>
                <div style={{ fontSize: 10, color: "#555", letterSpacing: 2, textTransform: "uppercase" }}>{l}</div>
              </div>
            ))}
          </div>
          <button onClick={() => setScreen("home")} style={{ padding: "13px 32px", borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${ex.color}, ${ex.color}bb)`, color: "#fff", fontSize: 11, letterSpacing: 3, textTransform: "uppercase", fontFamily: "'DM Sans'", fontWeight: 700, cursor: "pointer", boxShadow: `0 4px 20px ${ex.color}44` }}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ── DASHBOARD ─────────────────────────────────────────
  const card = (span, delay, children, extra = {}) => (
    <div style={{ background: "linear-gradient(145deg,#13132a,#0d0d1e)", border: "1px solid #1e1e3f", borderRadius: 16, padding: "20px", gridColumn: `span ${span}`, animation: `slideUp 0.4s ${delay}ms ease both`, ...extra }}>
      {children}
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0d0d1a", color: "#e8e0ff", fontFamily: "'DM Sans', sans-serif", padding: "24px 20px 48px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        @keyframes slideUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0d0d1a}::-webkit-scrollbar-thumb{background:#2a2a4a;border-radius:2px}
      `}</style>

      {/* Header */}
      <div style={{ maxWidth: 980, margin: "0 auto 24px", display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: "'Bebas Neue'", fontSize: 32, letterSpacing: 4, color: "#fff" }}>WORKOUT TRACKER</div>
          <div style={{ fontSize: 11, color: "#444", letterSpacing: 3, textTransform: "uppercase", marginTop: 2 }}>
            {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </div>
        </div>
        <div style={{ background: "#2ED57322", color: "#2ED573", border: "1px solid #2ED57344", borderRadius: 20, padding: "5px 14px", fontSize: 11, letterSpacing: 2, textTransform: "uppercase" }}>
          {workouts.length} sessions
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, maxWidth: 980, margin: "0 auto" }}>

        {/* Stat cards */}
        {card(1, 0,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 10 }}>Total Time</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 50, color: "#A29BFE", letterSpacing: 2, lineHeight: 1 }}>
              {Math.floor(totalTime / 3600)}<span style={{ fontSize: 28 }}>h</span> {Math.floor((totalTime % 3600) / 60)}<span style={{ fontSize: 28 }}>m</span>
            </div>
            <div style={{ fontSize: 11, color: "#555", letterSpacing: 2, textTransform: "uppercase", marginTop: 6 }}>All sessions</div>
          </>
        )}

        {card(1, 60,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 10 }}>Calories Burned</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 50, color: "#FF4757", letterSpacing: 2, lineHeight: 1 }}>
              {totalCal.toLocaleString()}
            </div>
            <div style={{ fontSize: 11, color: "#555", letterSpacing: 2, textTransform: "uppercase", marginTop: 6 }}>kcal total</div>
          </>
        )}

        {card(1, 120,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 10 }}>This Week</div>
            <div style={{ fontFamily: "'Bebas Neue'", fontSize: 50, color: "#FFA502", letterSpacing: 2, lineHeight: 1 }}>{weekWorkouts.length}</div>
            <div style={{ fontSize: 11, color: "#555", letterSpacing: 2, textTransform: "uppercase", marginTop: 6 }}>
              {Math.floor(weekWorkouts.reduce((a, w) => a + w.duration, 0) / 60)}m active
            </div>
          </>
        )}

        {/* Exercise picker */}
        {card(2, 180,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 14 }}>Start a Workout</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
              {EXERCISES.map(ex => {
                const sel = selected?.id === ex.id;
                return (
                  <div key={ex.id} onClick={() => setSelected(sel ? null : ex)} style={{
                    background: sel ? ex.color + "22" : "#0a0a18",
                    border: `1.5px solid ${sel ? ex.color : "#1e1e3f"}`,
                    borderRadius: 12, padding: "14px 6px", cursor: "pointer",
                    textAlign: "center", transition: "all 0.15s",
                    transform: sel ? "scale(1.06)" : "scale(1)",
                    boxShadow: sel ? `0 0 16px ${ex.color}33` : "none",
                  }}>
                    <div style={{ fontSize: 22, marginBottom: 4 }}>{ex.icon}</div>
                    <div style={{ fontSize: 9, letterSpacing: 1.5, textTransform: "uppercase", color: sel ? ex.color : "#555" }}>{ex.label}</div>
                  </div>
                );
              })}
            </div>
            <button
              disabled={!selected}
              onClick={() => selected && startWorkout(selected)}
              style={{
                width: "100%", marginTop: 14, padding: "14px",
                background: selected ? `linear-gradient(135deg, ${selected.color}, ${selected.color}99)` : "#1e1e3f",
                color: selected ? "#fff" : "#444", border: "none", borderRadius: 10,
                fontSize: 11, letterSpacing: 3, textTransform: "uppercase",
                fontFamily: "'DM Sans'", fontWeight: 700,
                cursor: selected ? "pointer" : "not-allowed",
                boxShadow: selected ? `0 4px 20px ${selected.color}44` : "none",
                transition: "all 0.2s",
              }}>
              {selected ? `▶  Start ${selected.label}` : "Select an exercise above"}
            </button>
          </>
        )}

        {/* Weekly Chart */}
        {card(1, 240,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 12 }}>Weekly Activity</div>
            <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 90 }}>
              {weekData.map((val, i) => (
                <div key={i} style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                  <div style={{
                    width: "100%", borderRadius: 4,
                    height: `${Math.max((val / maxDay) * 100, val > 0 ? 10 : 4)}%`,
                    background: i === todayIdx ? "#A29BFE" : val > 0 ? "#A29BFE55" : "#1a1a30",
                    boxShadow: i === todayIdx ? "0 0 10px #A29BFE55" : "none",
                    transition: "height 0.5s ease",
                  }} />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              {DAYS.map((d, i) => (
                <div key={i} style={{ flex: 1, textAlign: "center", fontSize: 10, color: i === todayIdx ? "#e8e0ff" : "#333", letterSpacing: 1 }}>{d}</div>
              ))}
            </div>
          </>
        )}

        {/* Recent Log */}
        {card(2, 300,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 12 }}>Recent Workouts</div>
            {workouts.slice(0, 4).map(w => {
              const cal = Math.round((w.duration / 60) * w.exercise.cal);
              return (
                <div key={w.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 10, background: "#0a0a18", border: "1px solid #1e1e3f", borderLeft: `3px solid ${w.exercise.color}`, marginBottom: 8 }}>
                  <span style={{ fontSize: 20 }}>{w.exercise.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{w.exercise.label}</div>
                    <div style={{ fontSize: 10, color: "#444", marginTop: 2, letterSpacing: 1 }}>
                      {new Date(w.date).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{formatDuration(w.duration)}</div>
                    <div style={{ fontSize: 10, color: w.exercise.color, marginTop: 2 }}>🔥 {cal} kcal</div>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); removeWorkout(w.id); }}
                    style={{ marginLeft: 10, background: "transparent", border: "1px solid #2a2a4a", color: "#ff6b6b", padding: "6px 8px", borderRadius: 8, cursor: "pointer", fontSize: 11 }}>
                    Remove
                  </button>
                </div>
              );
            })}
          </>
        )}

        {/* Personal Bests */}
        {card(1, 360,
          <>
            <div style={{ fontSize: 10, letterSpacing: 4, color: "#444", textTransform: "uppercase", marginBottom: 12 }}>Personal Bests 🏆</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {Object.values(bestByEx).map(w => (
                <div key={w.id} style={{ display: "flex", alignItems: "center", gap: 10, background: w.exercise.color + "12", border: `1px solid ${w.exercise.color}33`, borderRadius: 10, padding: "8px 12px" }}>
                  <span style={{ fontSize: 18 }}>{w.exercise.icon}</span>
                  <div style={{ flex: 1, fontSize: 11, color: "#888", letterSpacing: 1, textTransform: "uppercase" }}>{w.exercise.label}</div>
                  <div style={{ fontFamily: "'Bebas Neue'", fontSize: 18, color: w.exercise.color, letterSpacing: 2 }}>{formatDuration(w.duration)}</div>
                </div>
              ))}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
