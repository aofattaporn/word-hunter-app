import { useState, useEffect, useCallback } from "react";
import { Plus, Swords, LayoutGrid, RotateCcw, Trash2, ChevronLeft, ChevronRight, Sparkles, X, Check } from "lucide-react";
import { supabase } from "./supabaseClient";

function useSession() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSession(data.session);
      } else {
        supabase.auth.signInAnonymously().then(({ data }) => setSession(data.session));
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return session;
}

function useGames() {
  const [games, setGames] = useState(null);

  useEffect(() => {
    supabase.from("games").select("*").order("created_at").then(({ data }) => setGames(data || []));
  }, []);

  return games || [];
}

function useWords(userId, gameId) {
  const [words, setWords] = useState(null);

  const reload = useCallback(async () => {
    if (!userId || !gameId) return;
    const { data } = await supabase
      .from("word_entries")
      .select("*")
      .eq("user_id", userId)
      .eq("game_id", gameId)
      .order("created_at", { ascending: false });
    setWords(data || []);
  }, [userId, gameId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const addWord = useCallback(
    async (entry) => {
      const { error } = await supabase
        .from("word_entries")
        .insert({ user_id: userId, game_id: gameId, en: entry.en, th: entry.th, note: entry.note || null, pos: entry.pos || null });
      if (error) return error;
      await reload();
      return null;
    },
    [userId, gameId, reload]
  );

  const removeWord = useCallback(
    async (id) => {
      await supabase.from("word_entries").delete().eq("id", id);
      await reload();
    },
    [reload]
  );

  return { words: words || [], ready: words !== null, addWord, removeWord };
}

// ponytail: read-then-upsert, not atomic — fine for a single-user app, add an RPC increment if concurrent devices ever fight over the same row
async function recordReview(userId, wordId, correct) {
  const { data: existing } = await supabase
    .from("review_stats")
    .select("correct_count, incorrect_count")
    .eq("word_id", wordId)
    .maybeSingle();
  await supabase.from("review_stats").upsert(
    {
      word_id: wordId,
      user_id: userId,
      correct_count: (existing?.correct_count || 0) + (correct ? 1 : 0),
      incorrect_count: (existing?.incorrect_count || 0) + (correct ? 0 : 1),
      last_reviewed_at: new Date().toISOString(),
    },
    { onConflict: "word_id" }
  );
}

const INK = "#1b2130";
const INK_DEEP = "#141924";
const PARCH = "#f4ecd8";
const GOLD = "#caa53a";
const GOLD_DIM = "#8f7a3f";
const EMBER = "#c25b4a";
const SAGE = "#5c8f6f";

const POS_OPTIONS = [
  { value: "noun", label: "คำนาม" },
  { value: "verb", label: "คำกริยา" },
  { value: "adjective", label: "คำคุณศัพท์" },
  { value: "adverb", label: "คำวิเศษณ์" },
  { value: "other", label: "อื่นๆ" },
];
const posLabel = (value) => POS_OPTIONS.find((p) => p.value === value)?.label || value;

const shell = {
  fontFamily: "'Spectral', 'Georgia', serif",
  background: `radial-gradient(circle at 20% 0%, #232b40 0%, ${INK} 45%, ${INK} 100%)`,
  color: PARCH,
  borderRadius: 16,
  border: `1px solid ${GOLD_DIM}`,
  boxShadow: "0 24px 60px rgba(0,0,0,0.4)",
  overflow: "hidden",
  minHeight: 480,
};

function Header({ tab, setTab, count, games, gameId, setGameId }) {
  const tabs = [
    { id: "add", label: "บันทึกคำ", icon: Plus },
    { id: "cards", label: "คลังคำศัพท์", icon: LayoutGrid },
    { id: "flash", label: "ทบทวน", icon: RotateCcw },
    { id: "quiz", label: "ล่าคำศัพท์", icon: Swords },
  ];
  return (
    <div
      style={{
        background: "rgba(20,25,36,0.55)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        padding: "18px 20px 14px",
        borderBottom: `1px solid rgba(143,122,63,0.4)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 20, letterSpacing: 1, color: GOLD }}>
            Word Hunter
          </div>
          <div style={{ fontSize: 12.5, color: "#9aa0b4", marginTop: 2 }}>
            สมุดล่าคำศัพท์อังกฤษ · เก็บแล้ว {count} คำ
          </div>
        </div>
        {games.length > 1 && (
          <select
            className="wh-input"
            value={gameId || ""}
            onChange={(e) => setGameId(e.target.value)}
            style={{
              background: "rgba(244,236,216,0.06)",
              border: `1px solid ${GOLD_DIM}`,
              color: PARCH,
              borderRadius: 6,
              padding: "4px 6px",
              fontFamily: "'Spectral', serif",
              fontSize: 16,
              maxWidth: 120,
            }}
          >
            {games.map((g) => (
              <option key={g.id} value={g.id} style={{ color: INK_DEEP }}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="wh-tabs" style={{ display: "flex", gap: 4, overflowX: "auto" }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              className="wh-btn"
              onClick={() => setTab(t.id)}
              style={{
                fontFamily: "'Spectral', serif",
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "9px 14px",
                fontSize: 13.5,
                whiteSpace: "nowrap",
                flexShrink: 0,
                background: active ? GOLD : "rgba(244,236,216,0.05)",
                color: active ? INK_DEEP : "#9aa0b4",
                border: "none",
                borderRadius: 999,
                cursor: "pointer",
                transition: "background 0.25s ease, color 0.25s ease",
              }}
            >
              <Icon size={14} strokeWidth={2} />
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AddTab({ addWord, words, setTab }) {
  const [en, setEn] = useState("");
  const [th, setTh] = useState("");
  const [note, setNote] = useState("");
  const [pos, setPos] = useState("");
  const [error, setError] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  const submit = async () => {
    if (!en.trim() || !th.trim()) {
      setError("กรอกทั้งคำศัพท์และคำแปลก่อนนะ");
      return;
    }
    const err = await addWord({ en: en.trim(), th: th.trim(), note: note.trim(), pos: pos || null });
    if (err) {
      setError(err.code === "23505" ? "คำนี้มีอยู่ในสมุดแล้ว" : "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง");
      return;
    }
    setEn("");
    setTh("");
    setNote("");
    setPos("");
    setError("");
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const inputStyle = {
    width: "100%",
    background: "rgba(244,236,216,0.06)",
    backdropFilter: "blur(6px)",
    WebkitBackdropFilter: "blur(6px)",
    border: `1px solid ${GOLD_DIM}`,
    borderRadius: 8,
    padding: "10px 12px",
    color: PARCH,
    fontFamily: "'Spectral', serif",
    fontSize: 16,
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ fontSize: 13, color: "#9aa0b4", marginBottom: 18 }}>
        เจอคำแปลกในเกมแล้วไม่รู้ความหมาย? จดไว้ตรงนี้ก่อนออกล่าเควสต่อ
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>คำศัพท์ภาษาอังกฤษ</label>
          <input
            className="wh-input"
            style={inputStyle}
            value={en}
            onChange={(e) => { setEn(e.target.value); setError(""); }}
            placeholder="เช่น cinder, brimstone, wyrmling"
          />
        </div>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>คำแปลภาษาไทย</label>
          <input
            className="wh-input"
            style={inputStyle}
            value={th}
            onChange={(e) => { setTh(e.target.value); setError(""); }}
            placeholder="ความหมายของคำนี้"
          />
        </div>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>ประเภทคำ (ไม่บังคับ)</label>
          <select
            className="wh-input"
            value={pos}
            onChange={(e) => setPos(e.target.value)}
            style={inputStyle}
          >
            <option value="" style={{ color: INK_DEEP }}>ไม่ระบุ</option>
            {POS_OPTIONS.map((p) => (
              <option key={p.value} value={p.value} style={{ color: INK_DEEP }}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>บริบท / โน้ต (ไม่บังคับ)</label>
          <textarea
            className="wh-input"
            style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เจอคำนี้ตอนไหน เช่น ชื่อมอนสเตอร์ตัวไหน"
          />
        </div>
        {error && <div style={{ color: "#e8998c", fontSize: 13 }}>{error}</div>}
        <button
          className="wh-btn"
          onClick={submit}
          style={{
            marginTop: 4,
            background: GOLD,
            color: INK_DEEP,
            border: "none",
            borderRadius: 8,
            padding: "11px 16px",
            fontFamily: "'Cinzel', serif",
            fontSize: 14,
            letterSpacing: 0.5,
            cursor: "pointer",
          }}
        >
          {justAdded ? "บันทึกแล้ว ✓" : "บันทึกลงสมุด"}
        </button>
      </div>
      {words.length > 0 && (
        <div style={{ marginTop: 22, fontSize: 12.5, color: "#9aa0b4" }}>
          ล่าสุด: <span style={{ color: PARCH }}>{words[0]?.en}</span> — {words[0]?.th}
        </div>
      )}
      <div style={{ marginTop: 4 }}>
        {words.length >= 4 && (
          <button
            onClick={() => setTab("quiz")}
            style={{ background: "none", border: "none", color: SAGE, fontSize: 13, cursor: "pointer", padding: 0, marginTop: 8 }}
          >
            มีคำพอแล้ว ลองไปล่าคำศัพท์เลยไหม →
          </button>
        )}
      </div>
    </div>
  );
}

function CardsTab({ words, removeWord }) {
  const [flipped, setFlipped] = useState({});

  if (words.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>
        <Sparkles size={22} color={GOLD_DIM} style={{ marginBottom: 10 }} />
        <div>ยังไม่มีคำศัพท์ในสมุดเลย ไปที่แท็บ "บันทึกคำ" เพื่อเริ่มเก็บคำแรก</div>
      </div>
    );
  }

  return (
    <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
      {words.map((w, i) => {
        const isFlipped = !!flipped[w.id];
        return (
          <div
            key={w.id}
            className="wh-card wh-clickable wh-fade-in"
            style={{
              background: PARCH,
              color: INK_DEEP,
              borderRadius: 10,
              animationDelay: `${Math.min(i, 10) * 35}ms`,
              position: "relative",
              minHeight: 92,
              border: `1px solid ${GOLD_DIM}`,
            }}
          >
            <button
              className="wh-btn"
              onClick={() => {
                if (window.confirm(`ลบคำ "${w.en}" ออกจากสมุด?`)) removeWord(w.id);
              }}
              aria-label="ลบคำนี้"
              style={{
                position: "absolute", top: 2, right: 2, background: "none", border: "none",
                color: "#a4805a", cursor: "pointer", padding: 10,
              }}
            >
              <Trash2 size={14} />
            </button>
            <button
              onClick={() => setFlipped((f) => ({ ...f, [w.id]: !f[w.id] }))}
              style={{
                all: "unset", display: "block", width: "100%", boxSizing: "border-box",
                padding: "14px 14px 12px", cursor: "pointer", color: "inherit", font: "inherit",
                textAlign: "left",
              }}
            >
            {!isFlipped ? (
              <div>
                <div style={{ fontFamily: "'Cinzel', serif", fontSize: 17, marginBottom: 4 }}>{w.en}</div>
                {w.pos && <span style={posBadge}>{posLabel(w.pos)}</span>}
                <div style={{ fontSize: 11.5, color: "#8a7550", marginTop: 4 }}>แตะเพื่อดูคำแปล</div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 16, marginBottom: 4 }}>{w.th}</div>
                {w.note && <div style={{ fontSize: 11.5, color: "#8a7550" }}>{w.note}</div>}
              </div>
            )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function FlashTab({ words }) {
  const [order, setOrder] = useState(() => words.map((_, i) => i));
  const [idx, setIdx] = useState(0);
  const [flip, setFlip] = useState(false);

  useEffect(() => {
    setOrder(words.map((_, i) => i));
    setIdx(0);
    setFlip(false);
  }, [words.length]);

  if (words.length === 0) {
    return <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>ยังไม่มีคำให้ทบทวน ไปบันทึกคำก่อนนะ</div>;
  }

  const shuffle = () => {
    const arr = [...order];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setOrder(arr);
    setIdx(0);
    setFlip(false);
  };

  const w = words[order[idx]];
  const go = (dir) => {
    setFlip(false);
    setIdx((i) => (i + dir + order.length) % order.length);
  };

  return (
    <div style={{ padding: 26, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 12.5, color: "#9aa0b4", marginBottom: 14 }}>
        คำที่ {idx + 1} / {order.length}
      </div>
      <div
        className="wh-clickable"
        role="button"
        tabIndex={0}
        onClick={() => setFlip((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setFlip((f) => !f);
          }
        }}
        style={{ width: "100%", maxWidth: 340, minHeight: 160, cursor: "pointer", perspective: 1000 }}
      >
        <div
          style={{
            position: "relative", width: "100%", height: "100%", minHeight: 160,
            transformStyle: "preserve-3d", transition: "transform 0.5s ease",
            transform: flip ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div className="wh-card" style={flashFace}>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 26 }}>{w.en}</div>
            {w.pos && <span style={{ ...posBadge, marginTop: 8 }}>{posLabel(w.pos)}</span>}
            <div style={{ fontSize: 11, color: "#8a7550", marginTop: 12 }}>แตะการ์ดเพื่อพลิก</div>
          </div>
          <div className="wh-card" style={{ ...flashFace, transform: "rotateY(180deg)" }}>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{w.th}</div>
            {w.note && <div style={{ fontSize: 12.5, color: "#8a7550" }}>{w.note}</div>}
            <div style={{ fontSize: 11, color: "#8a7550", marginTop: 12 }}>แตะการ์ดเพื่อพลิก</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, alignItems: "center" }}>
        <button className="wh-btn" onClick={() => go(-1)} style={navBtn}><ChevronLeft size={16} /></button>
        <button className="wh-btn" onClick={shuffle} style={navBtn}><RotateCcw size={15} /></button>
        <button className="wh-btn" onClick={() => go(1)} style={navBtn}><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

const flashFace = {
  position: "absolute",
  inset: 0,
  background: PARCH,
  color: INK_DEEP,
  borderRadius: 14,
  border: `1px solid ${GOLD_DIM}`,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  padding: 20,
  textAlign: "center",
  backfaceVisibility: "hidden",
};

const posBadge = {
  display: "inline-block",
  fontSize: 10.5,
  color: GOLD_DIM,
  background: "rgba(143,122,63,0.14)",
  border: `1px solid ${GOLD_DIM}`,
  borderRadius: 999,
  padding: "1px 8px",
};

const navBtn = {
  background: "rgba(244,236,216,0.08)",
  border: `1px solid ${GOLD_DIM}`,
  color: PARCH,
  borderRadius: 8,
  width: 44,
  height: 44,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

function buildQuestion(words) {
  const target = words[Math.floor(Math.random() * words.length)];
  const askEn = Math.random() > 0.5;
  const pool = words.filter((w) => w.id !== target.id);
  const distractors = [];
  const poolCopy = [...pool];
  while (distractors.length < 3 && poolCopy.length > 0) {
    const i = Math.floor(Math.random() * poolCopy.length);
    distractors.push(poolCopy.splice(i, 1)[0]);
  }
  const options = [...distractors, target]
    .map((w) => (askEn ? w.th : w.en))
    .sort(() => Math.random() - 0.5);
  return { target, askEn, options };
}

function QuizTab({ words, userId }) {
  const [q, setQ] = useState(null);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    if (words.length >= 4) {
      setQ(buildQuestion(words));
      setSelected(null);
    }
  }, [words.length]);

  if (words.length < 4) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>
        <Swords size={22} color={GOLD_DIM} style={{ marginBottom: 10 }} />
        <div>ต้องมีคำศัพท์อย่างน้อย 4 คำถึงจะเริ่มล่าได้ (ตอนนี้มี {words.length} คำ)</div>
      </div>
    );
  }

  const answer = q ? (q.askEn ? q.target.th : q.target.en) : null;

  const pick = (opt) => {
    if (selected) return;
    setSelected(opt);
    const correct = opt === answer;
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    recordReview(userId, q.target.id, correct);
  };

  const next = () => {
    setQ(buildQuestion(words));
    setSelected(null);
  };

  return (
    <div style={{ padding: 26 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontSize: 12.5, color: "#9aa0b4" }}>ล่าคำศัพท์ — เลือกความหมายที่ถูกต้อง</div>
        <div style={{ fontSize: 13, color: GOLD, fontFamily: "'Cinzel', serif" }}>
          {score.correct} / {score.total}
        </div>
      </div>
      {score.total > 0 && (
        <div style={{ height: 4, borderRadius: 2, background: "rgba(244,236,216,0.08)", overflow: "hidden", marginBottom: 18 }}>
          <div
            style={{
              height: "100%",
              width: `${(score.correct / score.total) * 100}%`,
              background: SAGE,
              transition: "width 0.3s ease",
            }}
          />
        </div>
      )}
      {q && (
        <>
          <div
            key={`${q.target.id}-${q.askEn}`}
            className="wh-card wh-fade-in"
            style={{
              background: PARCH, color: INK_DEEP, borderRadius: 14, padding: "22px 20px",
              textAlign: "center", marginBottom: 16, border: `1px solid ${GOLD_DIM}`,
            }}
          >
            <div style={{ fontSize: 11.5, color: "#8a7550", marginBottom: 6 }}>
              {q.askEn ? "คำนี้แปลว่าอะไร" : "คำแปลนี้ตรงกับคำศัพท์ใด"}
            </div>
            <div style={{ fontFamily: "'Cinzel', serif", fontSize: 24 }}>
              {q.askEn ? q.target.en : q.target.th}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {q.options.map((opt, i) => {
              const isCorrect = opt === answer;
              const isPicked = opt === selected;
              let bg = "rgba(244,236,216,0.06)";
              let border = GOLD_DIM;
              let color = PARCH;
              if (selected) {
                if (isCorrect) { bg = "rgba(92,143,111,0.18)"; border = SAGE; color = "#bfe0cc"; }
                else if (isPicked) { bg = "rgba(194,91,74,0.18)"; border = EMBER; color = "#f0b3a8"; }
              }
              return (
                <button
                  key={i}
                  className="wh-btn"
                  onClick={() => pick(opt)}
                  style={{
                    background: bg, border: `1px solid ${border}`, color, borderRadius: 9,
                    padding: "12px 10px", fontSize: 14.5, fontFamily: "'Spectral', serif",
                    cursor: selected ? "default" : "pointer", display: "flex",
                    alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center",
                    transition: "background 0.25s ease, border-color 0.25s ease, color 0.25s ease, transform 0.15s ease",
                    transform: selected && isPicked ? "scale(1.03)" : "scale(1)",
                  }}
                >
                  {selected && isCorrect && <Check size={14} />}
                  {selected && isPicked && !isCorrect && <X size={14} />}
                  {opt}
                </button>
              );
            })}
          </div>
          {selected && (
            <button
              className="wh-btn"
              onClick={next}
              style={{
                marginTop: 16, width: "100%", background: GOLD, color: INK_DEEP, border: "none",
                borderRadius: 8, padding: "11px 16px", fontFamily: "'Cinzel', serif", fontSize: 14,
                cursor: "pointer",
              }}
            >
              คำถัดไป →
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function WordHunter() {
  const session = useSession();
  const games = useGames();
  const [gameId, setGameId] = useState(null);
  const [tab, setTab] = useState("add");

  useEffect(() => {
    if (games.length > 0 && !gameId) setGameId(games[0].id);
  }, [games, gameId]);

  const userId = session?.user?.id;
  const { words, ready, addWord, removeWord } = useWords(userId, gameId);

  const appReady = ready && !!userId && !!gameId;

  return (
    <div style={{ maxWidth: 480, margin: "0 auto" }}>
      <link
        href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Spectral:wght@400;500&display=swap"
        rel="stylesheet"
      />
      <div style={shell}>
        <Header tab={tab} setTab={setTab} count={words.length} games={games} gameId={gameId} setGameId={setGameId} />
        {!appReady ? (
          <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>กำลังเปิดสมุดล่าคำศัพท์...</div>
        ) : (
          <>
            {tab === "add" && <AddTab addWord={addWord} words={words} setTab={setTab} />}
            {tab === "cards" && <CardsTab words={words} removeWord={removeWord} />}
            {tab === "flash" && <FlashTab words={words} />}
            {tab === "quiz" && <QuizTab words={words} userId={userId} />}
          </>
        )}
      </div>
    </div>
  );
}
