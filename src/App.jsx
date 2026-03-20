import { useState, useEffect, useRef, useCallback } from "react";
import { getJson, setJson, listKeys } from "./supabase.js";
/* ════════════════════════════════════════════════
   CONSTANTS  (defined first — no TDZ issues)
════════════════════════════════════════════════ */
const USER_COLORS  = ["#E53935","#8E24AA","#1E88E5","#00897B","#F4511E","#6D4C41","#3949AB","#FB8C00","#7CB342","#00ACC1"];
const PEN_COLORS   = ["#E53935","#1E88E5","#43A047","#F4511E","#8E24AA","#FF8F00","#795548","#000000"];
const CHART_COLORS = ["#FF6B6B","#4ECDC4","#45B7D1","#FFA07A"];

const SC  = { 1:"#FF7043", 2:"#29B6F6", 3:"#66BB6A", 4:"#FF7043", 5:"#AB47BC" };
const SBG = { 1:"#FFF3E0", 2:"#E1F5FE", 3:"#E8F5E9", 4:"#FFF3E0", 5:"#F3E5F5" };
const ST  = {
  1:"설문지 만들기",
  2:"자료 수집 – 설문 조사하기",
  3:"자료 정리 – 표로 정리하고 백분율 계산하기",
  4:"그래프로 나타내기",
  5:"해석하고 발표하기",
};
const FEEDBACK_ITEMS = [
  "탐구 문제와 조사 내용이 잘 맞았는가?",
  "자료를 모으고 정리하는 과정이 정확했는가?",
  "계산과 비율 구하기가 정확했는가?",
  "선택한 그래프가 자료와 목적에 적절했는가?",
  "그래프의 제목, 축, 눈금이 정확했는가?",
  "그래프 해석이 정확하고 발표가 잘 되었는가?",
];
const GRAPH_CHECKLIST = ["제목이 잘 적혀 있는가?","축과 눈금이 정확한가?","자료가 정확히 표시되었는가?","자료의 출처를 밝혔는가?"];

/* ════════════════════════════════════════════════
   STYLES
════════════════════════════════════════════════ */
const inp = {
  width:"100%", padding:"11px 14px", border:"2.5px solid #E0E0E0",
  borderRadius:12, fontSize:14, boxSizing:"border-box", outline:"none",
  fontFamily:"Noto Sans KR,sans-serif", transition:"border-color .2s",
};
const th = { padding:"12px 14px", color:"white", fontWeight:700, textAlign:"center", fontFamily:"Jua,sans-serif", fontSize:13 };
const td = { padding:"11px 14px", fontSize:13 };

const navBtnStyle = (bg, color) => ({
  flex:1, padding:14, background:bg, color, border:"none",
  borderRadius:16, fontFamily:"Jua,sans-serif", fontWeight:700,
  fontSize:16, cursor:"pointer", transition:"all .2s",
  boxShadow: bg !== "#F5F5F5" ? `0 4px 14px ${bg}55` : "none",
});
const kidBtnStyle = (bg, color) => ({
  background:bg, color, border:"none", borderRadius:14,
  padding:"11px 14px", fontFamily:"Jua,sans-serif", fontSize:14,
  cursor:"pointer", width:"100%", fontWeight:700,
  boxShadow:`0 3px 10px ${bg}55`, transition:"all .2s",
});
const smBtnStyle = (bg="#fff", color="#555", border="#E0E0E0") => ({
  padding:"5px 10px", borderRadius:8, border:`1px solid ${border}`,
  background:bg, fontSize:12, cursor:"pointer", color,
  fontFamily:"Noto Sans KR,sans-serif",
});

const GLOBAL_CSS = `
  * { box-sizing: border-box; }
  @keyframes bounce {
    from { transform: translateY(0); opacity: .5; }
    to   { transform: translateY(-9px); opacity: 1; }
  }
  @keyframes lfGlow {
    0%,100% { box-shadow: 0 0 0 0 rgba(66,165,245,.2); }
    50%      { box-shadow: 0 0 0 6px rgba(66,165,245,.12); }
  }
  @keyframes lfPop {
    from { opacity:0; transform: scale(.7) translateY(5px); }
    to   { opacity:1; transform: scale(1) translateY(0); }
  }
  input:focus, textarea:focus {
    border-color: #42A5F5 !important;
    box-shadow: 0 0 0 3px rgba(66,165,245,.18) !important;
    outline: none !important;
  }
  button:hover  { filter: brightness(1.06); }
  button:active { transform: scale(.97); }
  ::-webkit-scrollbar { width:6px; height:6px; }
  ::-webkit-scrollbar-thumb { background:#CCC; border-radius:4px; }
  ::-webkit-scrollbar-track { background:transparent; }
`;


/* ════════════════════════════════════════════════
   UTILS
════════════════════════════════════════════════ */
const uColor   = (name, members = []) => USER_COLORS[Math.max(0, members.indexOf(name)) % USER_COLORS.length];
const initials = (n = "?") => n.slice(0, 2).toUpperCase();
/* ════════════════════════════════════════════════
   SMALL COMPONENTS  (defined before App uses them)
════════════════════════════════════════════════ */

function KidCard({ children, color = "#fff", border = "#E0E0E0", style = {} }) {
  return (
    <div style={{
      background: color, borderRadius: 20, padding: 22,
      boxShadow: "0 4px 18px rgba(0,0,0,.07)",
      border: `2.5px solid ${border}`, ...style,
    }}>
      {children}
    </div>
  );
}

function Chip({ children, color, bg }) {
  return (
    <span style={{
      fontSize: 12, background: bg, color, padding: "3px 10px",
      borderRadius: 20, fontWeight: 600, fontFamily: "Jua,sans-serif",
    }}>
      {children}
    </span>
  );
}

function AppNotice({ msg, type }) {
  const map = {
    info:    ["#E3F2FD", "#1565C0"],
    success: ["#E8F5E9", "#2E7D32"],
    error:   ["#FFEBEE", "#C62828"],
  };
  const [bg, c] = map[type] || map.info;
  return (
    <div style={{
      background: bg, color: c, borderRadius: 14, padding: "12px 18px",
      marginBottom: 14, textAlign: "center", fontSize: 14, fontWeight: 600,
      fontFamily: "Jua,sans-serif", border: `2px solid ${c}44`,
    }}>
      {msg}
    </div>
  );
}

function SectionTitle({ icon, color = "#333", children, noMargin = false }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: noMargin ? 0 : 16 }}>
      <span style={{ fontSize: 20 }}>{icon}</span>
      <span style={{ fontFamily: "Jua,sans-serif", fontSize: 16, color }}>{children}</span>
    </div>
  );
}

function FieldLabel({ children }) {
  return (
    <div style={{ fontFamily: "Jua,sans-serif", fontSize: 14, color: "#666", marginBottom: 8 }}>
      {children}
    </div>
  );
}

/* ════════════════════════════════════════════════
   LIVE FIELD — presence indicator
════════════════════════════════════════════════ */
function LiveField({ fieldId, who = [], children, style = {} }) {
  const active  = who.length > 0;
  const primary = active ? who[0].color : "#42A5F5";
  return (
    <div style={{ position: "relative", ...style }}>
      <div style={{
        borderRadius: 12,
        outline:   active ? `2.5px solid ${primary}` : "none",
        outlineOffset: 2,
        animation: active ? "lfGlow 1.8s ease-in-out infinite" : "none",
        transition: "outline .15s",
      }}>
        {children}
      </div>
      {active && (
        <div style={{
          position: "absolute", top: -28, right: 0,
          display: "flex", gap: 4, zIndex: 50,
          animation: "lfPop .15s ease",
        }}>
          {who.map((u) => (
            <div key={u.name} style={{
              display: "flex", alignItems: "center", gap: 5,
              background: u.color, color: "white", fontSize: 10, fontWeight: 700,
              padding: "3px 9px 3px 5px", borderRadius: "10px 10px 10px 2px",
              boxShadow: `0 3px 8px ${u.color}55`, whiteSpace: "nowrap",
              fontFamily: "Jua,sans-serif",
            }}>
              <span style={{
                width: 15, height: 15, borderRadius: "50%",
                background: "rgba(255,255,255,.3)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 8, fontWeight: 900,
              }}>
                {initials(u.name)}
              </span>
              {u.name} 편집 중
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════
   DRAWING CANVAS
════════════════════════════════════════════════ */
function DrawingCanvas({ groupId, userName, myColor, graphType, options, tblData, total }) {
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const curPts    = useRef([]);
  const [strokes,  setStrokes]  = useState([]);
  const [tool,     setTool]     = useState("pen");
  const [penColor, setPenColor] = useState(myColor || "#000000");
  const [lw,       setLw]       = useState(3);
  const CW = 560, CH = 400;

  useEffect(() => {
    const load = async () => {
      if (isDrawing.current) return;
      const d = await getJson(`canvas:${groupId}`);
      setStrokes(d?.strokes || []);
    };
    load();
    const t = setInterval(load, 1000);
    return () => clearInterval(t);
  }, [groupId]);

  useEffect(() => {
    if (!isDrawing.current) redrawAll(strokes);
  }, [strokes, graphType, options, total]);

  function redrawAll(sl) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, CW, CH);
    drawGuide(ctx);
    sl.forEach((s) => renderStroke(ctx, s));
  }

  function drawGuide(ctx) {
    ctx.strokeStyle = "#F0F0F0"; ctx.lineWidth = 0.5;
    for (let x = 0; x <= CW; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y <= CH; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    if (graphType === "막대") {
      const L = 66, R = 20, T = 30, B = 56;
      const gW = CW - L - R, gH = CH - T - B;
      const maxVal = Math.max(total || 1, 5);
      const ticks  = Math.min(maxVal, 10);

      ctx.strokeStyle = "#E8E8E8"; ctx.lineWidth = 0.8;
      ctx.fillStyle = "#888"; ctx.font = "11px Noto Sans KR,sans-serif"; ctx.textAlign = "right";
      for (let i = 0; i <= ticks; i++) {
        const val = Math.round(maxVal * i / ticks);
        const y   = (CH - B) - gH * i / ticks;
        ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(CW - R, y); ctx.stroke();
        ctx.fillText(String(val), L - 6, y + 4);
      }
      ctx.strokeStyle = "#333"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, CH - B); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L, CH - B); ctx.lineTo(CW - R, CH - B); ctx.stroke();

      ctx.fillStyle = "#333";
      const arrow = (ax, ay, dx, dy) => { ctx.beginPath(); ctx.moveTo(ax - dy * 4, ay + dx * 4); ctx.lineTo(ax + dx * 8, ay + dy * 8); ctx.lineTo(ax + dy * 4, ay - dx * 4); ctx.closePath(); ctx.fill(); };
      arrow(L, T, 0, -1); arrow(CW - R, CH - B, 1, 0);

      const colW = gW / (options.length || 4);
      ctx.strokeStyle = "#E8E8E8"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.fillStyle = "#555"; ctx.textAlign = "center"; ctx.font = "11px Noto Sans KR,sans-serif";
      options.forEach((opt, i) => {
        const x = L + colW * i + colW / 2;
        ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, CH - B); ctx.stroke();
        const lbl = opt.label || "";
        ctx.fillText(lbl.length > 6 ? lbl.slice(0, 5) + "…" : lbl, x, CH - B + 18);
      });
      ctx.setLineDash([]);

      ctx.save(); ctx.fillStyle = "#AAA"; ctx.font = "11px Noto Sans KR,sans-serif"; ctx.textAlign = "center";
      ctx.translate(14, CH / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("응답 수(명)", 0, 0); ctx.restore();
    } else {
      const cx = CW / 2, cy = CH / 2, r = Math.min(CW, CH) * 0.36;
      ctx.strokeStyle = "#CCCCCC"; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#AAAAAA"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#E8E8E8"; ctx.lineWidth = 1;
      [[1,0],[0,1],[-1,0],[0,-1]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * r, cy + dy * r); ctx.stroke();
      });
      ctx.fillStyle = "#BBBBBB"; ctx.font = "11px Noto Sans KR,sans-serif"; ctx.textAlign = "center";
      ctx.fillText("원의 중심", cx, cy - r - 10);
    }
  }

  function renderStroke(ctx, stroke) {
    if (!stroke.points || stroke.points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = stroke.color; ctx.lineWidth = stroke.lineWidth;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(stroke.points[0][0], stroke.points[0][1]);
    stroke.points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke(); ctx.restore();
  }

  function getPos(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = CW / rect.width, sy = CH / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return [(src.clientX - rect.left) * sx, (src.clientY - rect.top) * sy];
  }

  function onDown(e) { e.preventDefault(); isDrawing.current = true; curPts.current = [getPos(e)]; }
  function onMove(e) {
    e.preventDefault(); if (!isDrawing.current) return;
    const pos = getPos(e); curPts.current.push(pos);
    const pts = curPts.current; if (pts.length < 2) return;
    const ctx = canvasRef.current.getContext("2d");
    ctx.save();
    ctx.strokeStyle = tool === "eraser" ? "white" : penColor;
    ctx.lineWidth   = tool === "eraser" ? lw * 5 : lw;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(pts[pts.length-2][0], pts[pts.length-2][1]); ctx.lineTo(pts[pts.length-1][0], pts[pts.length-1][1]); ctx.stroke(); ctx.restore();
  }
  async function onUp() {
    if (!isDrawing.current) return; isDrawing.current = false;
    const pts = curPts.current; if (pts.length < 2) { curPts.current = []; return; }
    const sampled  = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
    const newStroke = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user: userName, color: tool === "eraser" ? "white" : penColor,
      tool, lineWidth: tool === "eraser" ? lw * 5 : lw, points: sampled,
    };
    curPts.current = [];
    const ex  = await getJson(`canvas:${groupId}`) || { strokes: [] };
    const upd = { strokes: [...ex.strokes.slice(-399), newStroke] };
    await setJson(`canvas:${groupId}`, upd);
    setStrokes([...upd.strokes]);
  }

  async function clearMine() {
    const d = await getJson(`canvas:${groupId}`) || { strokes: [] };
    const f = { strokes: d.strokes.filter((s) => s.user !== userName) };
    await setJson(`canvas:${groupId}`, f); setStrokes([...f.strokes]);
  }
  async function clearAll() {
    await setJson(`canvas:${groupId}`, { strokes: [] }); setStrokes([]);
  }

  const otherAuthors = [...new Set(strokes.filter((s) => s.user !== userName).map((s) => s.user))];

  return (
    <div>
      {/* toolbar */}
      <div style={{ background: "#F8F9FA", borderRadius: 14, padding: "12px 14px", marginBottom: 12, border: "1.5px solid #E8E8E8" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {[["pen","✏️ 펜"],["eraser","🧹 지우개"]].map(([t, lbl]) => (
            <button key={t} onClick={() => setTool(t)} style={{
              padding: "6px 14px", borderRadius: 20, cursor: "pointer",
              fontFamily: "Jua,sans-serif", fontSize: 12,
              border: `2px solid ${tool === t ? (t === "eraser" ? "#EF5350" : "#42A5F5") : "#E0E0E0"}`,
              background: tool === t ? (t === "eraser" ? "#FFEBEE" : "#E3F2FD") : "white",
              color: tool === t ? (t === "eraser" ? "#C62828" : "#1565C0") : "#666",
            }}>
              {lbl}
            </button>
          ))}

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: "#AAA" }}>두께</span>
            <input type="range" min="1" max="14" value={lw}
              onChange={(e) => setLw(Number(e.target.value))}
              style={{ width: 72, accentColor: "#42A5F5" }} />
            <span style={{
              width: lw * 2 + 2, height: lw * 2 + 2, borderRadius: "50%",
              background: tool === "eraser" ? "#CCC" : penColor,
              display: "inline-block", border: "1px solid #DDD", flexShrink: 0,
            }} />
          </div>

          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {PEN_COLORS.map((c) => (
              <button key={c} onClick={() => { setPenColor(c); setTool("pen"); }} style={{
                width: 22, height: 22, borderRadius: "50%", background: c,
                border: "none", padding: 0, cursor: "pointer",
                outline: penColor === c && tool === "pen" ? "3px solid #333" : "2px solid white",
                outlineOffset: 1, boxShadow: "0 1px 4px rgba(0,0,0,.25)",
              }} />
            ))}
          </div>

          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            <button onClick={clearMine} style={smBtnStyle()}>내 그림 지우기</button>
            <button onClick={clearAll}  style={smBtnStyle("#FFEBEE","#C62828","#FFCDD2")}>전체 지우기</button>
          </div>
        </div>

        {otherAuthors.length > 0 && (
          <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
            {otherAuthors.map((u) => {
              const s = strokes.find((x) => x.user === u);
              return (
                <div key={u} style={{
                  display: "flex", alignItems: "center", gap: 5, background: "white",
                  padding: "3px 10px 3px 6px", borderRadius: 12,
                  borderLeft: `3px solid ${s?.color || "#888"}`, fontSize: 11,
                }}>
                  <span style={{
                    width: 16, height: 16, borderRadius: "50%",
                    background: s?.color || "#888",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: "white", fontSize: 9, fontWeight: 700,
                  }}>
                    {initials(u)}
                  </span>
                  {u}
                </div>
              );
            })}
            <span style={{ fontSize: 11, color: "#AAA" }}>이(가) 그리는 중 ✏️</span>
          </div>
        )}
      </div>

      {/* canvas */}
      <div style={{ borderRadius: 16, overflow: "hidden", border: "2.5px solid #E0E0E0", boxShadow: "0 4px 16px rgba(0,0,0,.08)" }}>
        <canvas
          ref={canvasRef} width={CW} height={CH}
          style={{ width: "100%", display: "block", touchAction: "none", cursor: tool === "eraser" ? "cell" : "crosshair" }}
          onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp}
          onTouchStart={onDown} onTouchMove={onMove} onTouchEnd={onUp}
        />
      </div>
      <p style={{ fontSize: 11, color: "#AAA", marginTop: 8, textAlign: "center" }}>
        ✏️ 마우스나 손가락으로 그래프를 직접 그려보세요
      </p>
    </div>
  );
}

/* ════════════════════════════════════════════════
   MAIN APP
════════════════════════════════════════════════ */
export default function App() {
  const [page,         setPage]         = useState("home");
  const [userName,     setUserName]     = useState("");
  const [nameInput,    setNameInput]    = useState("");
  const [newGrpName,   setNewGrpName]   = useState("");
  const [joinCode,     setJoinCode]     = useState("");
  const [groupId,      setGroupId]      = useState("");
  const [groupData,    setGroupData]    = useState(null);
  const [isLeader,     setIsLeader]     = useState(false);
  const [allGroups,    setAllGroups]    = useState([]);
  const [notice,       setNotice]       = useState({ msg: "", type: "info" });
  const [selAnswer,    setSelAnswer]    = useState("");
  const [hasVoted,     setHasVoted]     = useState(false);
  const [myFeedback,   setMyFeedback]   = useState(Array(6).fill(null));
  const [feedbackDone, setFeedbackDone] = useState(false);
  const [presence,     setPresence]     = useState({});
  const [drafts,       setDrafts]       = useState({});

  const isMounted = useRef(true);
  const myField   = useRef("");
  const debTimers = useRef({});
  const intervals = useRef([]);
  const gdRef     = useRef(null); /* always-current groupData ref */

  useEffect(() => { gdRef.current = groupData; }, [groupData]);

  /* font */
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&family=Jua&display=swap";
    document.head.appendChild(l);
    return () => { isMounted.current = false; };
  }, []);

  const flash = (msg, type = "info") => {
    setNotice({ msg, type });
    setTimeout(() => { if (isMounted.current) setNotice({ msg: "", type: "info" }); }, 3500);
  };

  /* home: group list */
  useEffect(() => {
    const load = async () => {
      const keys = await listKeys("g:");
      if (!keys.length) { setAllGroups([]); return; }
      const list = [];
      for (const k of keys.slice(0, 12)) {
        const d = await getJson(k);
        if (d && d.step >= 2) list.push({ id: k.slice(2), ...d });
      }
      if (isMounted.current) setAllGroups(list);
    };
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  /* in-app polling */
  useEffect(() => {
    if (!groupId || !userName) return;

    const pollData = async () => {
      const d = await getJson(`g:${groupId}`);
      if (!d || !isMounted.current) return;
      setGroupData(d);
      setHasVoted(!!d.respondents?.includes(userName));
    };
    const pollPresence = async () => {
      const p = await getJson(`pres:${groupId}`);
      if (!isMounted.current) return;
      const now = Date.now(), live = {};
      if (p) Object.entries(p).forEach(([u, v]) => { if (now - v.ts < 5000) live[u] = v; });
      setPresence(live);
    };
    const heartbeat = async () => {
      const p = await getJson(`pres:${groupId}`) || {};
      const d = gdRef.current;
      const color = d ? uColor(userName, d.members) : USER_COLORS[0];
      await setJson(`pres:${groupId}`, { ...p, [userName]: { field: myField.current, color, ts: Date.now() } });
    };

    pollData(); pollPresence(); heartbeat();
    const t1 = setInterval(pollData,     800);
    const t2 = setInterval(pollPresence, 800);
    const t3 = setInterval(heartbeat,   2000);
    intervals.current = [t1, t2, t3];

    return () => {
      intervals.current.forEach(clearInterval);
      getJson(`pres:${groupId}`).then((p) => { if (!p) return; delete p[userName]; setJson(`pres:${groupId}`, p); });
    };
  }, [groupId, userName]);

  const onFocus = useCallback((fid) => { myField.current = fid; }, []);
  const onBlur  = useCallback(() => { myField.current = ""; }, []);

  /* ★ FAST saveData — optimistic update first, no pre-fetch */
  const saveData = useCallback(async (patches) => {
    const current = gdRef.current;
    if (!current) return;
    const merged = { ...current, ...patches };
    setGroupData(merged);       /* instant UI */
    gdRef.current = merged;
    await setJson(`g:${groupId}`, merged);
  }, [groupId]);

  const handleChange = (fid, value, patchFn) => {
    setDrafts((prev) => ({ ...prev, [fid]: value }));
    clearTimeout(debTimers.current[fid]);
    debTimers.current[fid] = setTimeout(() => patchFn(value), 500);
  };
  const dv = (fid, live) => (drafts[fid] !== undefined ? drafts[fid] : (live || ""));

  /* create */
  const createGroup = async () => {
    if (!nameInput.trim() || !newGrpName.trim()) { flash("이름과 모둠 이름을 입력해주세요", "error"); return; }
    const id = Math.random().toString(36).slice(2, 8).toUpperCase();
    const data = {
      name: newGrpName.trim(), date: new Date().toLocaleDateString("ko-KR"),
      leader: nameInput.trim(), members: [nameInput.trim()], step: 1,
      surveyTopic: "우리 반 생활 습관",
      surveyQuestion: "하루에 운동하는 시간은 얼마나 되나요?",
      surveyOptions: [
        { key: "opt1", label: "1시간 미만" }, { key: "opt2", label: "1~2시간" },
        { key: "opt3", label: "2~3시간"   }, { key: "opt4", label: "3시간 이상" },
      ],
      responses: { opt1:0, opt2:0, opt3:0, opt4:0 }, respondents: [],
      graphType: "막대", graphReason: "",
      interpretations: ["","",""], suggestion: "", feedbacks: {},
    };
    await setJson(`g:${id}`, data);
    setUserName(nameInput.trim()); setGroupId(id); setGroupData(data); setIsLeader(true); setPage("app");
  };

  const joinGroup = async () => {
    if (!nameInput.trim() || !joinCode.trim()) { flash("이름과 코드를 입력해주세요", "error"); return; }
    const code = joinCode.toUpperCase().trim();
    const d = await getJson(`g:${code}`);
    if (!d) { flash("모둠을 찾을 수 없습니다", "error"); return; }
    if (d.step < 2) { flash("아직 설문지가 배포되지 않았습니다", "error"); return; }
    if (!d.members.includes(nameInput.trim())) {
      d.members = [...d.members, nameInput.trim()];
      await setJson(`g:${code}`, d);
    }
    setUserName(nameInput.trim()); setGroupId(code); setGroupData(d); setIsLeader(false); setPage("app");
  };

  const distributeSurvey = async () => {
    const responses = {};
    (gdRef.current.surveyOptions || []).forEach((o) => { responses[o.key] = 0; });
    await saveData({ step: 2, responses });
    flash("설문지가 배포되었습니다! 모둠 코드를 공유하세요 🎉", "success");
  };

  const submitVote = async () => {
    if (!selAnswer || hasVoted) return;
    const fresh = await getJson(`g:${groupId}`);
    if (!fresh || fresh.respondents.includes(userName)) { setHasVoted(true); return; }
    fresh.responses[selAnswer] = (fresh.responses[selAnswer] || 0) + 1;
    fresh.respondents = [...fresh.respondents, userName];
    await setJson(`g:${groupId}`, fresh);
    setGroupData(fresh); setHasVoted(true);
    flash("응답이 제출되었습니다! 🎉", "success");
  };

  const submitFeedback = async () => {
    if (myFeedback.some((v) => v === null)) { flash("모든 항목을 평가해주세요", "error"); return; }
    const fresh = await getJson(`g:${groupId}`);
    if (!fresh) return;
    fresh.feedbacks = { ...fresh.feedbacks, [userName]: myFeedback };
    await setJson(`g:${groupId}`, fresh);
    setGroupData(fresh); setFeedbackDone(true);
    flash("피드백이 제출되었습니다! ✨", "success");
  };

  const whoIsOn   = (fid) => Object.entries(presence).filter(([u, v]) => v.field === fid && u !== userName).map(([u, v]) => ({ name: u, color: v.color }));
  const liveUsers = Object.entries(presence).map(([name, v]) => ({ name, color: v.color }));

  const calcTable = (data) => {
    const opts  = data.surveyOptions || [];
    const total = opts.reduce((s, o) => s + (data.responses?.[o.key] || 0), 0) || 0;
    return opts.map((opt) => {
      const count = data.responses?.[opt.key] || 0;
      return { ...opt, count, pct: total ? +((count / total) * 100).toFixed(1) : 0, angle: total ? +((count / total) * 360).toFixed(1) : 0 };
    });
  };

  /* ═══════════ HOME ═══════════ */
  if (page === "home") return (
    <div style={{
      fontFamily: "Noto Sans KR,sans-serif", minHeight: "100vh",
      background: "linear-gradient(180deg,#B3E5FC 0%,#E8F5E9 55%,#F9FBE7 100%)",
      position: "relative", overflow: "hidden",
    }}>
      <style>{GLOBAL_CSS}</style>

      {/* clouds */}
      {[[60,14,1.2],[300,30,0.8],[550,10,1],[850,22,0.9]].map(([l,t,sc],i) => (
        <div key={i} style={{
          position:"absolute", left:l, top:t,
          width:80*sc, height:30*sc,
          background:"white", borderRadius:50, opacity:.85,
          boxShadow:`${-10*sc}px ${8*sc}px 0 ${-2*sc}px white, ${10*sc}px ${8*sc}px 0 ${-4*sc}px white`,
        }}/>
      ))}

      <div style={{ position: "relative", zIndex: 2, paddingTop: 48 }}>
        <div style={{ textAlign: "center", marginBottom: 30 }}>
          <div style={{ fontSize: 60, lineHeight: 1, marginBottom: 10 }}>📊</div>
          <h1 style={{ fontFamily: "Jua,sans-serif", fontSize: 30, color: "#1B5E20", margin: "0 0 6px", textShadow: "0 2px 0 rgba(255,255,255,.7)" }}>
            우리 반 통계 탐구
          </h1>
          <p style={{ color: "#388E3C", margin: 0, fontSize: 14, fontWeight: 600 }}>
            모둠 공동 활동 플랫폼 · 1단계 ~ 5단계
          </p>
        </div>

        <div style={{ maxWidth: 520, margin: "0 auto", padding: "0 16px 80px" }}>
          {notice.msg && <AppNotice msg={notice.msg} type={notice.type} />}

          <KidCard color="#FFF9C4" border="#F9A825" style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 22 }}>👤</span>
              <label style={{ fontFamily: "Jua,sans-serif", fontSize: 16, color: "#555" }}>내 이름을 입력해요</label>
            </div>
            <input
              value={nameInput} onChange={(e) => setNameInput(e.target.value)}
              placeholder="예: 김민준"
              style={{ ...inp, borderColor: "#F9A825", fontSize: 16, fontFamily: "Jua,sans-serif", textAlign: "center" }}
            />
          </KidCard>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
            <KidCard color="#E8F5E9" border="#66BB6A">
              <div style={{ textAlign: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 36 }}>✨</div>
                <h3 style={{ fontFamily: "Jua,sans-serif", fontSize: 16, color: "#2E7D32", margin: "6px 0 4px" }}>새 모둠 만들기</h3>
                <p style={{ fontSize: 11, color: "#81C784", margin: 0, lineHeight: 1.5 }}>1단계부터 설문지를<br />직접 만들어요</p>
              </div>
              <input value={newGrpName} onChange={(e) => setNewGrpName(e.target.value)}
                placeholder="모둠 이름"
                style={{ ...inp, marginBottom: 12, textAlign: "center", fontFamily: "Jua,sans-serif" }} />
              <button onClick={createGroup} style={kidBtnStyle("#66BB6A", "#fff")}>만들기 →</button>
            </KidCard>

            <KidCard color="#E3F2FD" border="#42A5F5">
              <div style={{ textAlign: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 36 }}>🔗</div>
                <h3 style={{ fontFamily: "Jua,sans-serif", fontSize: 16, color: "#1565C0", margin: "6px 0 4px" }}>설문 참여하기</h3>
                <p style={{ fontSize: 11, color: "#90CAF9", margin: 0, lineHeight: 1.5 }}>코드 입력 후<br />2단계부터 참여해요</p>
              </div>
              <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="XXXXXX"
                style={{ ...inp, marginBottom: 12, textAlign: "center", letterSpacing: 6, fontFamily: "Jua,sans-serif", fontSize: 18 }} />
              <button onClick={joinGroup} style={kidBtnStyle("#42A5F5", "#fff")}>참여하기 →</button>
            </KidCard>
          </div>

          {allGroups.length > 0 && (
            <KidCard color="#fff" border="#E0E0E0">
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 20 }}>📋</span>
                <h3 style={{ fontFamily: "Jua,sans-serif", fontSize: 15, color: "#555", margin: 0 }}>활동 중인 모둠</h3>
              </div>
              {allGroups.map((g) => (
                <div key={g.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#FAFAFA", borderRadius: 12, marginBottom: 8, border: "1.5px solid #F0F0F0" }}>
                  <div>
                    <b style={{ color: "#333", fontFamily: "Jua,sans-serif" }}>{g.name}</b>
                    <span style={{ fontSize: 12, color: "#999", marginLeft: 8 }}>{g.members?.length || 0}명</span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Chip color="#1565C0" bg="#E3F2FD">{g.id}</Chip>
                    <Chip color="#E65100" bg="#FFF3E0">단계 {g.step}</Chip>
                  </div>
                </div>
              ))}
            </KidCard>
          )}
        </div>
      </div>

      {/* grass */}
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: 44,
        background: "linear-gradient(0deg,#388E3C,#66BB6A)",
        borderRadius: "50% 50% 0 0", opacity: .65, zIndex: 1, pointerEvents: "none",
      }} />
    </div>
  );

  /* ═══════════ APP ═══════════ */
  if (!groupData) return (
    <div style={{ textAlign: "center", padding: 60, fontFamily: "Jua,sans-serif", fontSize: 20, color: "#66BB6A" }}>
      🌱 로딩 중...
    </div>
  );

  const step    = groupData.step || 1;
  const tblData = calcTable(groupData);
  const total   = tblData.reduce((s, r) => s + r.count, 0);
  const myColor = uColor(userName, groupData.members);

  return (
    <div style={{ fontFamily: "Noto Sans KR,sans-serif", minHeight: "100vh", background: "linear-gradient(160deg,#E8F5E9 0%,#E3F2FD 55%,#F3E5F5 100%)" }}>
      <style>{GLOBAL_CSS}</style>

      {/* ─── TOP BAR ─── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "white", borderBottom: "2px solid #F0F0F0",
        padding: "10px 20px", position: "sticky", top: 0, zIndex: 30,
        boxShadow: "0 3px 12px rgba(0,0,0,.07)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 22 }}>📊</span>
          <b style={{ fontFamily: "Jua,sans-serif", fontSize: 16, color: "#2E7D32" }}>{groupData.name}</b>
          {step >= 2 && (
            <div style={{ background: "#E8F5E9", border: "2px solid #66BB6A", borderRadius: 10, padding: "2px 14px" }}>
              <span style={{ fontFamily: "Jua,sans-serif", fontSize: 14, color: "#2E7D32", letterSpacing: 4 }}>{groupId}</span>
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {liveUsers.slice(0, 6).map((u, i) => (
            <div key={u.name} title={u.name} style={{
              width: 30, height: 30, borderRadius: "50%", background: u.color,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "white", fontSize: 11, fontWeight: 700,
              border: "2.5px solid white", marginLeft: i === 0 ? 0 : -8,
              boxShadow: "0 2px 6px rgba(0,0,0,.2)", position: "relative", zIndex: 10 - i,
              fontFamily: "Jua,sans-serif",
            }}>
              {initials(u.name)}
              <span style={{ position: "absolute", bottom: 0, right: 0, width: 8, height: 8, background: "#69F0AE", borderRadius: "50%", border: "1.5px solid white" }} />
            </div>
          ))}
          {liveUsers.length > 0 && <span style={{ fontSize: 11, color: "#888", fontWeight: 600 }}>{liveUsers.length}명</span>}
          <button onClick={() => { setPage("home"); setGroupId(""); setGroupData(null); }}
            style={{ fontSize: 12, padding: "6px 14px", background: "#F1F3F5", border: "none", borderRadius: 20, cursor: "pointer", fontFamily: "Jua,sans-serif", color: "#666" }}>
            나가기
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 720, margin: "0 auto", padding: "16px 16px 60px" }}>

        {/* stepper */}
        <div style={{ display: "flex", gap: 5, marginBottom: 20, overflowX: "auto", paddingBottom: 4 }}>
          {[1,2,3,4,5].map((s) => (
            <div key={s} style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px", borderRadius: 24, flexShrink: 0,
              background: s === step ? SC[s] : s < step ? "#E8F5E9" : "white",
              border: `2.5px solid ${s <= step ? SC[s] : "#E0E0E0"}`,
              transition: "all .25s",
            }}>
              <span style={{
                width: 22, height: 22, borderRadius: "50%",
                background: s === step ? "white" : s < step ? SC[s] : "#E0E0E0",
                color: s === step ? SC[s] : s < step ? "white" : "#BBB",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 900, flexShrink: 0, fontFamily: "Jua,sans-serif",
              }}>
                {s < step ? "✓" : s}
              </span>
              <span style={{ fontSize: 11, fontWeight: 700, color: s === step ? "white" : s < step ? SC[s] : "#CCC", whiteSpace: "nowrap", fontFamily: "Jua,sans-serif" }}>
                {s === step ? ST[s] : `단계 ${s}`}
              </span>
            </div>
          ))}
        </div>

        {/* step header */}
        <div style={{
          background: `linear-gradient(135deg,${SC[step]},${SC[step]}CC)`,
          borderRadius: 20, padding: "18px 24px", marginBottom: 22,
          display: "flex", alignItems: "center", gap: 16,
          boxShadow: `0 6px 24px ${SC[step]}44`, position: "relative", overflow: "hidden",
        }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, background: "rgba(255,255,255,.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span style={{ fontFamily: "Jua,sans-serif", fontSize: 22, color: "white" }}>단계{step}</span>
          </div>
          <span style={{ fontFamily: "Jua,sans-serif", fontSize: 18, color: "white", fontWeight: 900 }}>{ST[step]}</span>
          <div style={{ position: "absolute", right: -20, top: -20, width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,.1)", pointerEvents: "none" }} />
        </div>

        {notice.msg && <AppNotice msg={notice.msg} type={notice.type} />}

        {/* ════ STEP 1 ════ */}
        {step === 1 && (
          isLeader ? (
            <>
              <KidCard color="#fff" border={SC[1]} style={{ marginBottom: 16 }}>
                <SectionTitle icon="📝" color={SC[1]}>설문지 만들기</SectionTitle>

                <FieldLabel>◆ 탐구 주제</FieldLabel>
                <LiveField fieldId="surveyTopic" who={whoIsOn("surveyTopic")}>
                  <input value={dv("surveyTopic", groupData.surveyTopic)}
                    onFocus={() => onFocus("surveyTopic")} onBlur={onBlur}
                    onChange={(e) => handleChange("surveyTopic", e.target.value, (v) => saveData({ surveyTopic: v }))}
                    placeholder="예: 우리 반 생활 습관"
                    style={{ ...inp, marginBottom: 16 }} />
                </LiveField>

                <FieldLabel>◆ 설문 질문</FieldLabel>
                <LiveField fieldId="surveyQuestion" who={whoIsOn("surveyQuestion")}>
                  <input value={dv("surveyQuestion", groupData.surveyQuestion)}
                    onFocus={() => onFocus("surveyQuestion")} onBlur={onBlur}
                    onChange={(e) => handleChange("surveyQuestion", e.target.value, (v) => saveData({ surveyQuestion: v }))}
                    placeholder="예: 하루에 운동하는 시간은 얼마나 되나요?"
                    style={{ ...inp, marginBottom: 16 }} />
                </LiveField>

                <FieldLabel>◆ 선택지 (최대 4개)</FieldLabel>
                <div style={{ background: SBG[1], borderRadius: 14, padding: 14, border: `2px dashed ${SC[1]}88` }}>
                  {(groupData.surveyOptions || []).map((opt, i) => (
                    <div key={opt.key} style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center" }}>
                      <span style={{ width: 28, height: 28, borderRadius: 8, background: SC[1], color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Jua,sans-serif", fontSize: 14, flexShrink: 0 }}>
                        {"①②③④"[i]}
                      </span>
                      <LiveField fieldId={`opt-${i}`} who={whoIsOn(`opt-${i}`)} style={{ flex: 1 }}>
                        <input value={dv(`opt-${i}`, opt.label)}
                          onFocus={() => onFocus(`opt-${i}`)} onBlur={onBlur}
                          onChange={(e) => {
                            const val = e.target.value;
                            handleChange(`opt-${i}`, val, (v) => {
                              const opts = [...(groupData.surveyOptions || [])];
                              opts[i] = { ...opts[i], label: v };
                              saveData({ surveyOptions: opts });
                            });
                          }}
                          placeholder={`선택지 ${i + 1}`} style={inp} />
                      </LiveField>
                      {(groupData.surveyOptions || []).length > 2 && (
                        <button onClick={() => { const opts = (groupData.surveyOptions || []).filter((_, j) => j !== i); saveData({ surveyOptions: opts }); }}
                          style={{ background: "#FFEBEE", color: "#C62828", border: "none", borderRadius: 8, padding: "7px 10px", cursor: "pointer", fontSize: 12 }}>✕</button>
                      )}
                    </div>
                  ))}
                  {(groupData.surveyOptions || []).length < 4 && (
                    <button onClick={() => { const opts = [...(groupData.surveyOptions || [])]; opts.push({ key: `opt${Date.now()}`, label: "" }); saveData({ surveyOptions: opts }); }}
                      style={{ background: "white", border: "2px dashed #E0E0E0", borderRadius: 12, padding: "9px 16px", fontSize: 13, cursor: "pointer", color: "#888", fontFamily: "Jua,sans-serif", width: "100%", marginTop: 4 }}>
                      ＋ 선택지 추가
                    </button>
                  )}
                </div>
              </KidCard>

              {/* preview */}
              <KidCard color="#FAFFFE" border="#A5D6A7" style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 16 }}>👁️</span>
                  <span style={{ fontFamily: "Jua,sans-serif", fontSize: 13, color: "#81C784" }}>설문지 미리보기</span>
                </div>
                <div style={{ background: "white", borderRadius: 14, border: "2px dashed #A5D6A7", padding: 18 }}>
                  <div style={{ textAlign: "center", fontFamily: "Jua,sans-serif", fontSize: 15, marginBottom: 14, color: "#333" }}>✂️ {groupData.surveyTopic || "(주제)"} 조사 설문지</div>
                  <div style={{ background: "#E8F5E9", borderRadius: 10, padding: "10px 14px", marginBottom: 14 }}>
                    <p style={{ fontWeight: 700, margin: 0, fontSize: 14, color: "#1B5E20" }}>{groupData.surveyQuestion || "(질문을 입력해주세요)"}</p>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {(groupData.surveyOptions || []).map((opt) => (
                      <div key={opt.key} style={{ display: "flex", alignItems: "center", gap: 8, background: "#FAFAFA", padding: "9px 12px", borderRadius: 10, border: "2px solid #E0E0E0", fontSize: 13 }}>
                        ☐ {opt.label || "(선택지)"}
                      </div>
                    ))}
                  </div>
                  <p style={{ textAlign: "center", fontSize: 11, color: "#AAA", margin: "12px 0 0" }}>개인 정보 보호를 위해 이름을 적지 않습니다. 솔직하게 답해 주세요.</p>
                </div>
              </KidCard>

              {/* distribute CTA */}
              <div style={{ background: "linear-gradient(135deg,#FFF8E1,#FFF3E0)", borderRadius: 24, padding: "28px 24px", textAlign: "center", border: "3px solid #FFCC02", boxShadow: "0 6px 20px rgba(255,193,7,.2)" }}>
                <div style={{ fontSize: 48, marginBottom: 10 }}>📢</div>
                <p style={{ fontFamily: "Jua,sans-serif", color: "#E65100", fontSize: 18, margin: "0 0 6px" }}>설문지가 완성되었나요?</p>
                <p style={{ color: "#999", fontSize: 13, margin: "0 0 20px" }}>배포하기를 누르면 모둠 코드가 활성화됩니다</p>
                <button onClick={distributeSurvey} style={{
                  background: "linear-gradient(135deg,#FF7043,#FF5722)", color: "white",
                  border: "none", borderRadius: 20, padding: "16px 52px",
                  fontFamily: "Jua,sans-serif", fontSize: 18, cursor: "pointer",
                  boxShadow: "0 6px 20px rgba(255,112,67,.45)", letterSpacing: 1,
                }}>
                  📋 설문지 배포하기 →
                </button>
              </div>
            </>
          ) : (
            <KidCard color="#FFF9E6" border="#FFCC02" style={{ textAlign: "center", padding: "52px 24px" }}>
              <div style={{ fontSize: 54, marginBottom: 16 }}>⏳</div>
              <h3 style={{ fontFamily: "Jua,sans-serif", color: SC[1], margin: "0 0 10px", fontSize: 20 }}>설문지 준비 중</h3>
              <p style={{ color: "#888", fontSize: 14, lineHeight: 1.8 }}>
                모둠장 <b style={{ color: "#333" }}>{groupData.leader}</b>이(가)<br />설문지를 작성하고 있어요!
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 20 }}>
                {[0,1,2].map((i) => (
                  <span key={i} style={{ width: 12, height: 12, borderRadius: "50%", background: SC[1], display: "inline-block", animation: `bounce .9s ease-in-out ${i * 0.2}s infinite alternate` }} />
                ))}
              </div>
            </KidCard>
          )
        )}

        {/* ════ STEP 2 ════ */}
        {step === 2 && (
          <>
            {isLeader && (
              <KidCard color="#E8F5E9" border="#66BB6A" style={{ marginBottom: 16, textAlign: "center" }}>
                <p style={{ fontFamily: "Jua,sans-serif", color: "#2E7D32", fontSize: 15, margin: "0 0 8px" }}>✅ 설문지가 배포되었습니다!</p>
                <p style={{ fontSize: 13, color: "#666", margin: "0 0 12px" }}>아래 코드를 친구들에게 공유하세요</p>
                <div style={{ fontFamily: "Jua,sans-serif", fontSize: 40, color: "#1B5E20", letterSpacing: 10, background: "white", borderRadius: 16, padding: "14px 28px", display: "inline-block", border: "3px solid #66BB6A", boxShadow: "0 4px 14px rgba(102,187,106,.25)" }}>
                  {groupId}
                </div>
              </KidCard>
            )}

            <KidCard color="#fff" border="#A5D6A7" style={{ marginBottom: 16 }}>
              <SectionTitle icon="✂️" color={SC[2]}>{groupData.surveyTopic} 조사 설문지</SectionTitle>
              <div style={{ background: SBG[2], borderRadius: 14, padding: 16, marginBottom: 16, border: `2px dashed ${SC[2]}66` }}>
                <p style={{ fontFamily: "Jua,sans-serif", textAlign: "center", margin: "0 0 14px", fontSize: 15, color: "#1565C0" }}>{groupData.surveyQuestion}</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {(groupData.surveyOptions || []).map((opt) => (
                    <label key={opt.key} style={{
                      display: "flex", alignItems: "center", gap: 10,
                      cursor: hasVoted ? "default" : "pointer",
                      background: selAnswer === opt.key ? "#BBDEFB" : "white",
                      padding: "12px 14px", borderRadius: 12,
                      border: `2.5px solid ${selAnswer === opt.key ? SC[2] : "#E0E0E0"}`,
                      transition: "all .2s",
                      boxShadow: selAnswer === opt.key ? `0 3px 8px rgba(41,182,246,.3)` : "none",
                    }}>
                      <input type="radio" name="ans" value={opt.key}
                        checked={selAnswer === opt.key}
                        onChange={() => !hasVoted && setSelAnswer(opt.key)}
                        disabled={hasVoted}
                        style={{ accentColor: SC[2], width: 17, height: 17 }} />
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <p style={{ textAlign: "center", fontSize: 12, color: "#AAA", margin: "0 0 14px" }}>개인 정보 보호를 위해 이름을 적지 않습니다. 솔직하게 답해 주세요.</p>
              {!hasVoted ? (
                <button onClick={submitVote} disabled={!selAnswer}
                  style={kidBtnStyle(selAnswer ? SC[2] : "#CCC", "#fff")}>
                  📝 응답 제출하기
                </button>
              ) : (
                <div style={{ background: "#E8F5E9", borderRadius: 12, padding: 14, textAlign: "center", fontFamily: "Jua,sans-serif", fontSize: 15, color: "#2E7D32", border: "2px solid #A5D6A7" }}>
                  ✅ 응답 완료! 고마워요 😊
                </div>
              )}
            </KidCard>

            <KidCard color="#fff" border="#90CAF9">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <SectionTitle icon="📊" color={SC[2]} noMargin>실시간 응답 현황</SectionTitle>
                <Chip color="#1565C0" bg="#E3F2FD">{total}명 응답</Chip>
              </div>
              {tblData.map((row, i) => {
                const pct = total > 0 ? (row.count / total) * 100 : 0;
                return (
                  <div key={row.key} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>{row.label}</span>
                      <span style={{ color: "#666", fontFamily: "Jua,sans-serif" }}>
                        {row.count}명 <span style={{ color: CHART_COLORS[i % 4], fontWeight: 700 }}>({pct.toFixed(0)}%)</span>
                      </span>
                    </div>
                    <div style={{ background: "#F1F3F5", borderRadius: 10, height: 16, overflow: "hidden", border: "1px solid #E0E0E0" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: CHART_COLORS[i % 4], borderRadius: 10, transition: "width .6s ease", boxShadow: `0 2px 4px ${CHART_COLORS[i % 4]}66` }} />
                    </div>
                  </div>
                );
              })}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, borderTop: "1px solid #F0F0F0", paddingTop: 12 }}>
                {groupData.members?.map((m) => (
                  <Chip key={m}
                    color={groupData.respondents?.includes(m) ? "#2E7D32" : "#999"}
                    bg={groupData.respondents?.includes(m) ? "#E8F5E9" : "#F5F5F5"}>
                    {groupData.respondents?.includes(m) ? "✓ " : ""}{m}
                  </Chip>
                ))}
              </div>
            </KidCard>

            <KidCard color="#FFF9E6" border="#FFB300" style={{ marginTop: 14 }}>
              <SectionTitle icon="🚩" color="#E65100">자료 수집 시 주의사항</SectionTitle>
              {["모든 친구들에게 공평하게 설문지를 나누어 줍니다.","설문 조사 내용을 다른 친구에게 보여 주지 않습니다.","응답 내용을 정확하게 기록합니다.","정해진 시간 안에 설문을 마칩니다."].map((t, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8, fontSize: 13, color: "#555" }}>
                  <span style={{ color: SC[2], fontWeight: 900, flexShrink: 0 }}>•</span>{t}
                </div>
              ))}
            </KidCard>
          </>
        )}

        {/* ════ STEP 3 ════ */}
        {step === 3 && (
          <>
            <div style={{ background: "linear-gradient(135deg,#E3F2FD,#E8EAF6)", borderRadius: 16, padding: "16px 20px", marginBottom: 16, border: "2px solid #90CAF9", display: "flex", gap: 16, alignItems: "center" }}>
              <span style={{ fontSize: 28, flexShrink: 0 }}>🧮</span>
              <div style={{ fontFamily: "'Courier New',monospace", fontSize: 14, lineHeight: 2.2, color: "#1A237E" }}>
                <span style={{ background: "#FFEE58", padding: "1px 6px", borderRadius: 4 }}>백분율</span> = (응답수 ÷ 전체) × 100
                <br />
                <span style={{ background: "#80CBC4", padding: "1px 6px", borderRadius: 4, color: "white" }}>중심각</span> = 백분율 × 3.6°
              </div>
            </div>

            <KidCard color="#fff" border={SC[3]} style={{ marginBottom: 16, overflowX: "auto" }}>
              <SectionTitle icon="📋" color={SC[3]}>{groupData.surveyTopic} 조사 결과</SectionTitle>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14, minWidth: 340, borderRadius: 12, overflow: "hidden" }}>
                <thead>
                  <tr>
                    <th style={{ ...th, background: SC[3] }}>항목</th>
                    <th style={{ ...th, background: SC[3] }}>응답 수(명)</th>
                    <th style={{ ...th, background: "#FDD835", color: "#333" }}>백분율(%)</th>
                    <th style={{ ...th, background: SC[3] }}>중심각(°)</th>
                  </tr>
                </thead>
                <tbody>
                  {tblData.map((row, i) => (
                    <tr key={row.key} style={{ background: i % 2 === 0 ? "#F8F9FA" : "white" }}>
                      <td style={td}>{row.label}</td>
                      <td style={{ ...td, textAlign: "center", fontFamily: "Jua,sans-serif" }}>{row.count}</td>
                      <td style={{ ...td, textAlign: "center", background: "#FFFDE7", fontFamily: "Jua,sans-serif", fontWeight: 700, color: "#F57F17" }}>{row.pct}%</td>
                      <td style={{ ...td, textAlign: "center", fontFamily: "Jua,sans-serif" }}>{row.angle}°</td>
                    </tr>
                  ))}
                  <tr style={{ background: "#E8F5E9", fontWeight: 700 }}>
                    <td style={td}>합계</td>
                    <td style={{ ...td, textAlign: "center", fontFamily: "Jua,sans-serif" }}>{total}</td>
                    <td style={{ ...td, textAlign: "center", color: SC[3], fontFamily: "Jua,sans-serif" }}>100%</td>
                    <td style={{ ...td, textAlign: "center", fontFamily: "Jua,sans-serif" }}>360°</td>
                  </tr>
                </tbody>
              </table>
            </KidCard>

            <KidCard color="#FFFDE7" border="#FDD835">
              <SectionTitle icon="✅" color="#F57F17">확인 체크리스트</SectionTitle>
              {["응답 수를 모두 더하면 전체 학생 수와 같나요?","백분율의 합이 100%가 되나요?","중심각의 합이 360°가 되나요?"].map((item, i) => (
                <label key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, cursor: "pointer" }}>
                  <input type="checkbox" style={{ width: 20, height: 20, accentColor: SC[3], flexShrink: 0 }} />
                  <span style={{ fontSize: 14, color: "#555" }}>{item}</span>
                </label>
              ))}
            </KidCard>
          </>
        )}

        {/* ════ STEP 4 ════ */}
        {step === 4 && (
          <>
            <KidCard color="#fff" border={SC[4]} style={{ marginBottom: 16 }}>
              <SectionTitle icon="📊" color={SC[4]}>그래프 종류 선택</SectionTitle>
              <div style={{ display: "flex", gap: 12, marginBottom: 18 }}>
                {["막대","원형"].map((type) => (
                  <button key={type} onClick={() => saveData({ graphType: type })} style={{
                    flex: 1, padding: "14px 10px", borderRadius: 16, cursor: "pointer",
                    fontFamily: "Jua,sans-serif", fontSize: 15,
                    background: groupData.graphType === type ? SC[4] : "#F5F5F5",
                    color: groupData.graphType === type ? "white" : "#777",
                    border: `3px solid ${groupData.graphType === type ? SC[4] : "#E0E0E0"}`,
                    boxShadow: groupData.graphType === type ? `0 4px 14px ${SC[4]}55` : "none",
                    transition: "all .2s",
                  }}>
                    {type === "막대" ? "📊 막대그래프" : "🥧 원그래프"}
                  </button>
                ))}
              </div>
              <FieldLabel>◆ 선택한 이유</FieldLabel>
              <LiveField fieldId="graphReason" who={whoIsOn("graphReason")}>
                <textarea value={dv("graphReason", groupData.graphReason)}
                  onFocus={() => onFocus("graphReason")} onBlur={onBlur}
                  onChange={(e) => handleChange("graphReason", e.target.value, (v) => saveData({ graphReason: v }))}
                  placeholder="그래프를 선택한 이유를 입력하세요…"
                  style={{ ...inp, resize: "vertical", minHeight: 64 }} />
              </LiveField>
            </KidCard>

            <KidCard color="#fff" border={SC[4]}>
              <SectionTitle icon="✏️" color={SC[4]}>그래프 직접 그리기</SectionTitle>
              <DrawingCanvas groupId={groupId} userName={userName} myColor={myColor}
                graphType={groupData.graphType} options={groupData.surveyOptions || []}
                tblData={tblData} total={total} />
            </KidCard>

            <KidCard color="#FFF3E0" border="#FFCC02" style={{ marginTop: 14 }}>
              <SectionTitle icon="✅" color="#E65100">그래프 작성 체크리스트</SectionTitle>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {GRAPH_CHECKLIST.map((item, i) => (
                  <label key={i} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", background: "white", padding: "10px 14px", borderRadius: 12, border: "1.5px solid #FFE082", fontSize: 13 }}>
                    <input type="checkbox" style={{ width: 17, height: 17, accentColor: SC[4] }} />
                    {item}
                  </label>
                ))}
              </div>
            </KidCard>
          </>
        )}

        {/* ════ STEP 5 ════ */}
        {step === 5 && (
          <>
            <KidCard color="#fff" border={SC[5]} style={{ marginBottom: 16 }}>
              <SectionTitle icon="◆" color={SC[5]}>그래프에서 알 수 있는 것 3가지</SectionTitle>
              {[0,1,2].map((i) => {
                const fid = `interp-${i}`;
                return (
                  <div key={i} style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "flex-start" }}>
                    <span style={{ width: 32, height: 32, borderRadius: 10, background: SC[5], color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Jua,sans-serif", fontSize: 16, flexShrink: 0 }}>
                      {i + 1}
                    </span>
                    <LiveField fieldId={fid} who={whoIsOn(fid)} style={{ flex: 1 }}>
                      <textarea value={dv(fid, groupData.interpretations?.[i])}
                        onFocus={() => onFocus(fid)} onBlur={onBlur}
                        onChange={(e) => {
                          const val = e.target.value;
                          handleChange(fid, val, (v) => {
                            const arr = [...(groupData.interpretations || ["","",""])];
                            arr[i] = v;
                            saveData({ interpretations: arr });
                          });
                        }}
                        placeholder={`알 수 있는 것 ${i + 1}번을 입력하세요…`}
                        style={{ ...inp, resize: "vertical", minHeight: 62, width: "100%", boxSizing: "border-box" }} />
                    </LiveField>
                  </div>
                );
              })}
            </KidCard>

            <KidCard color="#fff" border={SC[5]} style={{ marginBottom: 16 }}>
              <SectionTitle icon="💬" color={SC[5]}>제안하고 싶은 것</SectionTitle>
              <LiveField fieldId="suggestion" who={whoIsOn("suggestion")}>
                <textarea value={dv("suggestion", groupData.suggestion)}
                  onFocus={() => onFocus("suggestion")} onBlur={onBlur}
                  onChange={(e) => handleChange("suggestion", e.target.value, (v) => saveData({ suggestion: v }))}
                  placeholder="조사 결과를 바탕으로 제안하고 싶은 것을 입력하세요…"
                  style={{ ...inp, resize: "vertical", minHeight: 90 }} />
              </LiveField>
            </KidCard>

            <KidCard color="#fff" border={SC[5]}>
              <SectionTitle icon="🌟" color={SC[5]}>모둠별 발표 및 상호 피드백</SectionTitle>
              <p style={{ color: "#AAA", fontSize: 12, margin: "0 0 14px" }}>잘됨 ✓ 또는 보완 필요 ⚠ 로 평가해 주세요</p>
              <div style={{ overflowX: "auto", borderRadius: 14, border: `2px solid ${SC[5]}33` }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 360 }}>
                  <thead>
                    <tr>
                      <th style={{ ...th, background: SC[5], minWidth: 190 }}>피드백 항목</th>
                      <th style={{ ...th, background: "#66BB6A" }}>잘됨 ✓</th>
                      <th style={{ ...th, background: "#FFA726" }}>보완 필요 ⚠</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FEEDBACK_ITEMS.map((item, i) => (
                      <tr key={i} style={{ background: i % 2 === 0 ? "#FAF5FF" : "white" }}>
                        <td style={td}>{item}</td>
                        {["good","needs"].map((val) => (
                          <td key={val} style={{ ...td, textAlign: "center" }}>
                            <input type="radio" name={`fb${i}`} value={val}
                              checked={myFeedback[i] === val}
                              onChange={() => { if (!feedbackDone) { const f = [...myFeedback]; f[i] = val; setMyFeedback(f); } }}
                              style={{ width: 19, height: 19, accentColor: val === "good" ? "#66BB6A" : "#FFA726", cursor: "pointer" }} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!feedbackDone ? (
                <button onClick={submitFeedback} style={{ ...kidBtnStyle(SC[5], "#fff"), marginTop: 14 }}>
                  피드백 제출하기 🌟
                </button>
              ) : (
                <div style={{ marginTop: 14, background: SBG[5], borderRadius: 14, padding: 14, textAlign: "center", fontFamily: "Jua,sans-serif", fontSize: 15, color: SC[5], border: `2px solid ${SC[5]}44` }}>
                  ✅ 피드백 제출 완료!
                </div>
              )}
              {Object.keys(groupData.feedbacks || {}).length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <b style={{ color: "#666", fontSize: 13 }}>받은 피드백 ({Object.keys(groupData.feedbacks).length}명)</b>
                  {Object.entries(groupData.feedbacks).map(([from, items]) => (
                    <div key={from} style={{ background: SBG[5], borderRadius: 12, padding: "10px 14px", marginTop: 8, border: `1.5px solid ${SC[5]}33` }}>
                      <b style={{ fontSize: 13, fontFamily: "Jua,sans-serif" }}>👤 {from}</b>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                        {FEEDBACK_ITEMS.map((label, i) => (
                          <Chip key={i}
                            color={items[i] === "good" ? "#2E7D32" : "#E65100"}
                            bg={items[i] === "good" ? "#E8F5E9" : "#FFF3E0"}>
                            {items[i] === "good" ? "✓" : "⚠"} {label.replace("?", "")}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </KidCard>
          </>
        )}

        {/* ─── step nav ─── */}
        <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
          {isLeader && step > 2 && (
            <button onClick={() => saveData({ step: step - 1 })}
              style={{ ...navBtnStyle("#F5F5F5", "#555"), border: "2px solid #E0E0E0" }}>
              ← 이전 단계
            </button>
          )}
          {isLeader && step >= 2 && step < 5 && (
            <button onClick={() => saveData({ step: step + 1 })}
              style={{ ...navBtnStyle(SC[step], "white"), marginLeft: step > 2 ? "0" : "auto" }}>
              다음 단계 →
            </button>
          )}
          {!isLeader && step >= 2 && (
            <div style={{ background: "#F5F5F5", borderRadius: 14, padding: "12px 18px", textAlign: "center", width: "100%", fontSize: 13, color: "#AAA" }}>
              단계 이동은 모둠장 <b style={{ color: "#555", fontFamily: "Jua,sans-serif" }}>{groupData.leader}</b>이(가) 진행합니다
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
