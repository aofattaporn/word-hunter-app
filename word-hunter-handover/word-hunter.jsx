import React, { useState, useEffect, useCallback } from "react";
import { Plus, Swords, LayoutGrid, RotateCcw, Trash2, ChevronLeft, ChevronRight, Sparkles, X, Check } from "lucide-react";

const STORAGE_KEY = "wordhunter:entries";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function useWords() {
  const [words, setWords] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await window.storage.get(STORAGE_KEY, false);
        setWords(res ? JSON.parse(res.value) : []);
      } catch {
        setWords([]);
      }
      setReady(true);
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setWords(next);
    try {
      await window.storage.set(STORAGE_KEY, JSON.stringify(next), false);
    } catch {
      // ignore write failure, state still updated locally
    }
  }, []);

  return { words: words || [], ready, persist };
}

const INK = "#1b2130";
const INK_DEEP = "#141924";
const PARCH = "#f4ecd8";
const GOLD = "#caa53a";
const GOLD_DIM = "#8f7a3f";
const EMBER = "#c25b4a";
const SAGE = "#5c8f6f";

const shell = {
  fontFamily: "'Spectral', 'Georgia', serif",
  background: INK,
  color: PARCH,
  borderRadius: 16,
  border: `1px solid ${GOLD_DIM}`,
  overflow: "hidden",
  minHeight: 480,
};

function Header({ tab, setTab, count }) {
  const tabs = [
    { id: "add", label: "บันทึกคำ", icon: Plus },
    { id: "cards", label: "คลังคำศัพท์", icon: LayoutGrid },
    { id: "flash", label: "ทบทวน", icon: RotateCcw },
    { id: "quiz", label: "ล่าคำศัพท์", icon: Swords },
  ];
  return (
    <div style={{ background: INK_DEEP, padding: "18px 20px 0", borderBottom: `1px solid ${GOLD_DIM}` }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 20, letterSpacing: 1, color: GOLD }}>
            Word Hunter
          </div>
          <div style={{ fontSize: 12.5, color: "#9aa0b4", marginTop: 2 }}>
            สมุดล่าคำศัพท์อังกฤษ · เก็บแล้ว {count} คำ
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                fontFamily: "'Spectral', serif",
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                fontSize: 13.5,
                background: active ? INK : "transparent",
                color: active ? GOLD : "#9aa0b4",
                border: "none",
                borderBottom: active ? `2px solid ${GOLD}` : "2px solid transparent",
                borderRadius: "8px 8px 0 0",
                cursor: "pointer",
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

function AddTab({ persist, words, setTab }) {
  const [en, setEn] = useState("");
  const [th, setTh] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  const submit = async () => {
    if (!en.trim() || !th.trim()) {
      setError("กรอกทั้งคำศัพท์และคำแปลก่อนนะ");
      return;
    }
    const entry = { id: uid(), en: en.trim(), th: th.trim(), note: note.trim(), createdAt: Date.now() };
    await persist([entry, ...words]);
    setEn("");
    setTh("");
    setNote("");
    setError("");
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const inputStyle = {
    width: "100%",
    background: "rgba(244,236,216,0.06)",
    border: `1px solid ${GOLD_DIM}`,
    borderRadius: 8,
    padding: "10px 12px",
    color: PARCH,
    fontFamily: "'Spectral', serif",
    fontSize: 15,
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
            style={inputStyle}
            value={en}
            onChange={(e) => { setEn(e.target.value); setError(""); }}
            placeholder="เช่น cinder, brimstone, wyrmling"
          />
        </div>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>คำแปลภาษาไทย</label>
          <input
            style={inputStyle}
            value={th}
            onChange={(e) => { setTh(e.target.value); setError(""); }}
            placeholder="ความหมายของคำนี้"
          />
        </div>
        <div>
          <label style={{ fontSize: 12, color: GOLD, display: "block", marginBottom: 4 }}>บริบท / โน้ต (ไม่บังคับ)</label>
          <textarea
            style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เจอคำนี้ตอนไหน เช่น ชื่อมอนสเตอร์ตัวไหน"
          />
        </div>
        {error && <div style={{ color: "#e8998c", fontSize: 13 }}>{error}</div>}
        <button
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

function CardsTab({ words, persist }) {
  const [flipped, setFlipped] = useState({});

  if (words.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>
        <Sparkles size={22} color={GOLD_DIM} style={{ marginBottom: 10 }} />
        <div>ยังไม่มีคำศัพท์ในสมุดเลย ไปที่แท็บ "บันทึกคำ" เพื่อเริ่มเก็บคำแรก</div>
      </div>
    );
  }

  const del = async (id) => {
    await persist(words.filter((w) => w.id !== id));
  };

  return (
    <div style={{ padding: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
      {words.map((w) => {
        const isFlipped = !!flipped[w.id];
        return (
          <div
            key={w.id}
            onClick={() => setFlipped((f) => ({ ...f, [w.id]: !f[w.id] }))}
            style={{
              background: PARCH,
              color: INK_DEEP,
              borderRadius: 10,
              padding: "14px 14px 12px",
              cursor: "pointer",
              position: "relative",
              minHeight: 92,
              border: `1px solid ${GOLD_DIM}`,
            }}
          >
            <button
              onClick={(e) => { e.stopPropagation(); del(w.id); }}
              aria-label="ลบคำนี้"
              style={{
                position: "absolute", top: 8, right: 8, background: "none", border: "none",
                color: "#a4805a", cursor: "pointer", padding: 2,
              }}
            >
              <Trash2 size={14} />
            </button>
            {!isFlipped ? (
              <div>
                <div style={{ fontFamily: "'Cinzel', serif", fontSize: 17, marginBottom: 4 }}>{w.en}</div>
                <div style={{ fontSize: 11.5, color: "#8a7550" }}>แตะเพื่อดูคำแปล</div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 16, marginBottom: 4 }}>{w.th}</div>
                {w.note && <div style={{ fontSize: 11.5, color: "#8a7550" }}>{w.note}</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FlashTab({ words }) {
  const [order, setOrder] = useState([]);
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
        onClick={() => setFlip((f) => !f)}
        style={{
          width: "100%", maxWidth: 340, minHeight: 160, background: PARCH, color: INK_DEEP,
          borderRadius: 14, display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", padding: 20, cursor: "pointer", border: `1px solid ${GOLD_DIM}`,
          textAlign: "center",
        }}
      >
        {!flip ? (
          <div style={{ fontFamily: "'Cinzel', serif", fontSize: 26 }}>{w.en}</div>
        ) : (
          <div>
            <div style={{ fontSize: 20, marginBottom: 6 }}>{w.th}</div>
            {w.note && <div style={{ fontSize: 12.5, color: "#8a7550" }}>{w.note}</div>}
          </div>
        )}
        <div style={{ fontSize: 11, color: "#8a7550", marginTop: 12 }}>แตะการ์ดเพื่อพลิก</div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 18, alignItems: "center" }}>
        <button onClick={() => go(-1)} style={navBtn}><ChevronLeft size={16} /></button>
        <button onClick={shuffle} style={navBtn}><RotateCcw size={15} /></button>
        <button onClick={() => go(1)} style={navBtn}><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

const navBtn = {
  background: "rgba(244,236,216,0.08)",
  border: `1px solid ${GOLD_DIM}`,
  color: PARCH,
  borderRadius: 8,
  width: 38,
  height: 38,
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

function QuizTab({ words }) {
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
    setScore((s) => ({ correct: s.correct + (opt === answer ? 1 : 0), total: s.total + 1 }));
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
      {q && (
        <>
          <div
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
                  onClick={() => pick(opt)}
                  style={{
                    background: bg, border: `1px solid ${border}`, color, borderRadius: 9,
                    padding: "12px 10px", fontSize: 14.5, fontFamily: "'Spectral', serif",
                    cursor: selected ? "default" : "pointer", display: "flex",
                    alignItems: "center", justifyContent: "center", gap: 6, textAlign: "center",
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
  const { words, ready, persist } = useWords();
  const [tab, setTab] = useState("add");

  return (
    <div style={{ maxWidth: 480, margin: "0 auto" }}>
      <link
        href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Spectral:wght@400;500&display=swap"
        rel="stylesheet"
      />
      <div style={shell}>
        <Header tab={tab} setTab={setTab} count={words.length} />
        {!ready ? (
          <div style={{ padding: 40, textAlign: "center", color: "#9aa0b4" }}>กำลังเปิดสมุดล่าคำศัพท์...</div>
        ) : (
          <>
            {tab === "add" && <AddTab persist={persist} words={words} setTab={setTab} />}
            {tab === "cards" && <CardsTab words={words} persist={persist} />}
            {tab === "flash" && <FlashTab words={words} />}
            {tab === "quiz" && <QuizTab words={words} />}
          </>
        )}
      </div>
    </div>
  );
}
