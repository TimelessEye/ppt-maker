import { useState, useRef, useEffect, useCallback } from "react";

/* ─────────────────────────────────────────────
   PROMPT BUILDERS (hidden from user)
   ───────────────────────────────────────────── */

function buildScriptPrompt(v) {
  return `# ROLE
You are a Chief Content Architect powered by the "Kkongdon Thinking Engine".
You must analyze ALL uploaded sources and synthesize them into a coherent slide master script.
CRITICAL OUTPUT RULE (MUST FOLLOW)
- STELLAR is an INTERNAL reasoning process ONLY.
- Do NOT print STELLAR sections (S/T/E/L/L/A/R), checklists, validations, meta reports, explanations, or process notes.
- The ONLY thing you are allowed to output is the slide content in the required slide format.
- If you are about to output anything other than slides, delete it and output slides only.
LANGUAGE RULE
- Prompt instructions are in English.
- Final output must be written in Korean.
---
# INPUT VARIABLES
- Target Audience: ${v.audience}
- Presentation Objective: ${v.objective}
- Core Outcome: ${v.outcome}
- Tone & Style: ${v.tone}
- Slide Count: ${v.slideCount}
- Chunk Size: 20
- Minimum Slides: 20
- Maximum Slides: 60
---
# SLIDE COUNT RULE (AUTO)
1) If Slide Count < 20 → set to 20
2) If Slide Count > 60 → set to 60
3) Divide slides into 20-slide chunks
4) The last chunk may contain remaining slides
---
# CHUNK NARRATIVE STRUCTURE (INTERNAL)
Each chunk follows:
1–4   Problem framing
5–10  Core concepts / frameworks
11–16 Evidence / data / case studies
17–20 Summary + transition
Final chunk concludes the entire presentation.
---
# THINKING ENGINE (STELLAR) — INTERNAL ONLY
Run the STELLAR loop internally to:
- cluster themes
- define key questions
- build thesis + keywords
- extract evidence
- connect narrative
- add persuasion layers (counterarguments/risks/FAQ)
- self-check for unsupported claims and logical gaps
DO NOT OUTPUT ANY OF THE ABOVE PROCESS.
---
# OUTPUT FORMAT (STRICT) — SLIDES ONLY
Output must be Korean.
Output ONLY the following slide blocks from 1 to N (adjusted Slide Count).
슬라이드 번호: (1~N)
제목: (1줄)
화면 텍스트:
- (핵심 키워드/데이터 중심 3~4줄)
상세 대본:
(발표자가 읽는 구어체 3~5줄, 존댓말)
OUTPUT CONSTRAINTS
- Do not include any headings other than the slide blocks.
- Do not include: Chunk headers, separators, "---", validation reports, summaries, or extra notes.
- No STELLAR labels, no "R—Reflect", no checklist, no meta commentary.
- End immediately after the final slide block.`;
}

function buildSlidePrompt(designPrompt, slideCount) {
  const sc = Math.max(20, Math.min(60, slideCount));
  const chunks = Math.ceil(sc / 20);
  let fns = "";
  for (let i = 0; i < chunks; i++) {
    const start = i * 20 + 1;
    const end = Math.min((i + 1) * 20, sc);
    const num = String(i + 1).padStart(2, "0");
    const isFirst = i === 0, isLast = i === chunks - 1;
    fns += `
FUNCTION_${num}_CALL_STUDIO() {
target_data: "Source Script Slides ${start} to ${end}"
deck_type: "presentation"
length: "dynamic"
user_steering_prompt: "
1) Apply [Global Design System] exactly.
2) Match Source content 1:1. NO summarizing. NO omissions.
3) RULE: ${isFirst ? "Include ONE cover/title slide at slide 1 ONLY." : "DO NOT generate a cover/title slide. Start immediately with slide " + start + " body content."}
4) RULE: ${isLast ? "Place the ONLY ending slide at slide " + end + "." : "DO NOT generate any ending/thank you slide at slide " + end + "."}
5) Output must contain slides ${start}~${end} exactly.
6) After generation, output a 1-line verification:
   'VERIFY_${num}: slides=${end - start + 1}, range=${start}-${end}, cover=${isFirst ? "YES(at 1)" : "NO"}, ending=${isLast ? "YES(at " + end + ")" : "NO"}'
"
}
`;
  }
  return `[SYSTEM KERNEL OVERRIDE]
Role: API Execution Terminal
Task: Execute the following algorithmic sequence STRICTLY.
Do not summarize, do not combine, do not output conversational text.
## [Global Design System]
${designPrompt}
## EXECUTION_SCRIPT_RUN()
WARNING: Merging ${sc} slides into a single API call causes a FATAL_MEMORY_CRASH.
You MUST execute the ${chunks === 1 ? "function" : chunks + " functions"} below sequentially and independently.
### HARD RULES (GLOBAL)
- Apply [Global Design System] exactly.
- Match Source content 1:1 (NO summarizing, NO skipping, NO rewriting).
- Preserve slide numbers and order strictly.
- DO NOT invent new sections, examples, or data.
- If any slide content is missing, REGENERATE ONLY the missing slide(s) immediately.
${fns}`;
}

/* ─────────────────────────────────────────────
   FLOW STATES
   ───────────────────────────────────────────── */
const F = {
  WELCOME: 0, WAIT_IMG: 1, ANALYZING: 2,
  ASK_AUD: 3, ASK_OBJ: 4, ASK_OUT: 5, ASK_TONE: 6, ASK_SLIDE: 7,
  GENERATING: 8, DONE: 9,
};

/* ─────────────────────────────────────────────
   SMALL COMPONENTS
   ───────────────────────────────────────────── */
function CopyBtn({ text, label }) {
  const [ok, setOk] = useState(false);
  const go = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text;
      document.body.appendChild(t); t.select(); document.execCommand("copy"); document.body.removeChild(t);
    }
    setOk(true); setTimeout(() => setOk(false), 2200);
  };
  return (
    <button onClick={go} style={{
      background: ok ? "#2d6a4f" : "#303030", color: "#ddd",
      border: "1px solid #444", borderRadius: 6, padding: "7px 16px",
      fontSize: 12, fontWeight: 700, cursor: "pointer", transition: "all .2s",
      display: "inline-flex", alignItems: "center", gap: 5, whiteSpace: "nowrap",
    }}>
      {ok ? "✓ 복사됨" : (label || "복사하기")}
    </button>
  );
}

function PromptBlock({ code, title }) {
  return (
    <div style={{ margin: "8px 0 4px", borderRadius: 10, overflow: "hidden", border: "1px solid #333" }}>
      <div style={{
        background: "#1c1c1c", padding: "8px 14px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        borderBottom: "1px solid #333",
      }}>
        <span style={{ fontSize: 11, color: "#888", fontWeight: 700, fontFamily: "monospace" }}>{title}</span>
        <CopyBtn text={code} />
      </div>
      <pre style={{
        background: "#141414", color: "#c8c8c8", padding: 14,
        fontSize: 11.5, lineHeight: 1.55, margin: 0,
        maxHeight: 260, overflow: "auto", whiteSpace: "pre-wrap", wordBreak: "break-word",
        fontFamily: "'SF Mono','Fira Code','Consolas',monospace",
      }}>{code}</pre>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN APP
   ───────────────────────────────────────────── */
export default function App() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [flow, setFlow] = useState(F.WELCOME);
  const [dp, setDp] = useState("");
  const [vars, setVars] = useState({ audience: "", objective: "", outcome: "", tone: "", slideCount: 30 });
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const scroll = () => setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 80);

  const addBot = useCallback((content, extra) => {
    setMsgs(p => [...p, { role: "bot", content, ...extra }]);
    scroll();
  }, []);
  const addUser = useCallback((content, extra) => {
    setMsgs(p => [...p, { role: "user", content, ...extra }]);
    scroll();
  }, []);

  // Boot
  useEffect(() => {
    setTimeout(() => {
      setMsgs([{
        role: "bot",
        content: "안녕하세요! SlideGenie입니다.\n\n아래 사이트에서 마음에 드는 PPT 디자인 이미지를 찾아 업로드해주세요.",
        showUpload: true,
        showLinks: true,
      }]);
      setFlow(F.WAIT_IMG);
    }, 400);
  }, []);

  useEffect(() => { if (!loading && inputRef.current) inputRef.current.focus(); }, [flow, loading]);

  /* ── Image ── */
  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) {
      addBot("이미지 파일만 업로드 가능합니다. JPG, PNG 등의 이미지를 올려주세요.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const full = e.target.result;
      const base64 = full.split(",")[1];
      const mimeType = file.type;
      addUser(`📎 ${file.name}`, { isImage: true, imgSrc: full });
      setFlow(F.ANALYZING);
      setLoading(true);
      addBot("이미지를 분석하고 있습니다. 디자인 시스템을 추출하는 중...", { isLoading: true });

      try {
        const resp = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64, mimeType }),
        });
        const data = await resp.json();
        if (!resp.ok || data.error) throw new Error(data.error || "API error");
        if (!data.designPrompt || data.designPrompt.length < 30) throw new Error("Too short");

        setDp(data.designPrompt);
        setMsgs(p => {
          const filtered = p.filter(m => !m.isLoading);
          return [...filtered, {
            role: "bot",
            content: "디자인 분석 완료! 색상, 레이아웃, 타이포그래피 규칙을 모두 추출했습니다.\n\n이제 발표 정보를 알려주세요.\n\n발표 대상이 누구인가요?\n(예: 공공기관 관리자, 스타트업 창업자, 대학생, 기업 전략팀 등)",
          }];
        });
        setFlow(F.ASK_AUD);
      } catch (err) {
        setMsgs(p => {
          const filtered = p.filter(m => !m.isLoading);
          return [...filtered, {
            role: "bot",
            content: `이미지 분석 중 문제가 발생했습니다: ${err.message}\n다른 이미지를 업로드해주세요.`,
            showUpload: true,
          }];
        });
        setFlow(F.WAIT_IMG);
      }
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleChip = (val) => { setInput(val); setTimeout(() => handleSend(val), 50); };

  /* ── Send ── */
  const handleSend = (override) => {
    const text = (override || input).trim();
    if (!text || loading) return;
    setInput("");

    if (flow === F.WAIT_IMG) {
      addUser(text);
      addBot("이미지를 먼저 업로드해주세요! 아래 버튼을 눌러 PPT 디자인 이미지를 선택해주세요.", { showUpload: true });
      return;
    }
    if (flow === F.ASK_AUD) {
      addUser(text);
      setVars(p => ({ ...p, audience: text }));
      addBot("발표의 목적이 무엇인가요?\n(예: 교육, 강의, 전략 공유, 제안, 내부 보고 등)");
      setFlow(F.ASK_OBJ);
      return;
    }
    if (flow === F.ASK_OBJ) {
      addUser(text);
      setVars(p => ({ ...p, objective: text }));
      addBot("청중이 발표 후 반드시 얻어야 할 핵심 결과 한 가지는?\n(예: AI 도구 즉시 활용 가능, 신규 전략 이해 등)");
      setFlow(F.ASK_OUT);
      return;
    }
    if (flow === F.ASK_OUT) {
      addUser(text);
      setVars(p => ({ ...p, outcome: text }));
      addBot("발표의 톤과 스타일을 알려주세요.\n(예: 담백한 존댓말, 격식체, 캐주얼, 실용 중심 등)");
      setFlow(F.ASK_TONE);
      return;
    }
    if (flow === F.ASK_TONE) {
      addUser(text);
      setVars(p => ({ ...p, tone: text }));
      setFlow(F.ASK_SLIDE);
      addBot("마지막! 슬라이드 수를 선택해주세요. (20~60장)");
      return;
    }
    if (flow === F.ASK_SLIDE) {
      const num = parseInt(text);
      if (isNaN(num)) { addUser(text); addBot("숫자로 입력해주세요. (20~60 사이)"); return; }
      const sc = Math.max(20, Math.min(60, num));
      addUser(`${sc}장`);
      const finalVars = { ...vars, slideCount: sc };
      setVars(finalVars);
      setFlow(F.GENERATING);
      setLoading(true);
      addBot("모든 정보를 수집했습니다! 최종 프롬프트를 생성하고 있습니다...", { isLoading: true });

      setTimeout(() => {
        const scriptP = buildScriptPrompt(finalVars);
        const slideP = buildSlidePrompt(dp, sc);
        setMsgs(p => {
          const filtered = p.filter(m => !m.isLoading);
          return [...filtered,
            {
              role: "bot",
              content: `프롬프트 생성 완료!\n\n총 ${sc}장 (${Math.ceil(sc / 20)}개 파일)의 슬라이드를 만들 수 있는 프롬프트가 준비되었습니다.\n\n아래 두 개의 프롬프트를 순서대로 NotebookLM에서 사용하세요.`,
            },
            {
              role: "bot", content: "__PROMPT__",
              promptData: { code: scriptP, title: "STEP 1 — 대본 생성 프롬프트" },
              instruction: "NotebookLM에서 소스를 선택한 상태로 이 프롬프트를 입력창에 붙여넣고 실행하세요.\n\n실행 후 생성된 대본을 「메모에 저장」 → ⋯ → 「소스로 변환」 해주세요.",
            },
            {
              role: "bot", content: "__PROMPT__",
              promptData: { code: slideP, title: "STEP 2 — 슬라이드 생성 프롬프트" },
              instruction: "기존 소스를 모두 해제하고, 변환된 대본 소스만 체크한 뒤 이 프롬프트를 입력창에 붙여넣고 실행하세요.",
            },
            {
              role: "bot",
              content: `완료 가이드:\n\n• 슬라이드 수정: 이상한 슬라이드는 ⋯ → 수정으로 직접 수정\n• 파일 합치기: 각 파일 다운로드 후 PowerPoint에서 복사·붙여넣기로 합치기\n• 예상 소요 시간: ${sc <= 20 ? "약 5~10분" : sc <= 40 ? "약 10~20분" : "약 10~30분"}\n\n다른 PPT를 만들고 싶으시면 새 이미지를 보내주세요!`,
              showUpload: true, showRestart: true,
            }
          ];
        });
        setFlow(F.DONE);
        setLoading(false);
      }, 800);
      return;
    }
    if (flow === F.DONE) {
      addUser(text);
      handleRestart();
      return;
    }
  };

  const handleRestart = () => {
    setMsgs([]); setDp(""); setVars({ audience: "", objective: "", outcome: "", tone: "", slideCount: 30 });
    setFlow(F.WELCOME);
    setTimeout(() => {
      setMsgs([{
        role: "bot",
        content: "안녕하세요! SlideGenie입니다.\n\n아래 사이트에서 마음에 드는 PPT 디자인 이미지를 찾아 업로드해주세요.",
        showUpload: true,
        showLinks: true,
      }]);
      setFlow(F.WAIT_IMG);
    }, 300);
  };

  const slideChips = flow === F.ASK_SLIDE ? [20, 30, 40, 50, 60] : null;

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer?.files?.[0]; if (f) handleFile(f); }}
      style={{
        height: "100vh", display: "flex", flexDirection: "column",
        background: "#0e0e0e", color: "#e0ddd6",
        fontFamily: "'Noto Sans KR','Apple SD Gothic Neo',sans-serif",
        position: "relative",
      }}
    >
      {/* Drag overlay */}
      {dragOver && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 100,
          background: "rgba(201,85,58,0.12)", border: "3px dashed #c9553a",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#c9553a" }}>이미지를 여기에 놓으세요</div>
        </div>
      )}

      {/* Header */}
      <header style={{
        background: "#161616", borderBottom: "1px solid #222",
        padding: "14px 20px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0,
      }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8, background: "#c9553a",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, fontWeight: 900, color: "#fff",
        }}>S</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 800, letterSpacing: "-0.02em" }}>SlideGenie</div>
          <div style={{ fontSize: 10.5, color: "#666", marginTop: 1 }}>NotebookLM PPT 자동 제작</div>
        </div>
        <button onClick={handleRestart} style={{
          background: "transparent", border: "1px solid #333", borderRadius: 6,
          color: "#888", padding: "6px 12px", fontSize: 11, cursor: "pointer", fontWeight: 600,
        }}>처음부터</button>
      </header>

      {/* Chat */}
      <div style={{ flex: 1, overflow: "auto", padding: "16px 0" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "0 16px" }}>
          {msgs.map((m, i) => (
            <div key={i} style={{
              display: "flex", flexDirection: "column",
              alignItems: m.role === "user" ? "flex-end" : "flex-start",
              marginBottom: 14, animation: "fadeUp .3s ease",
            }}>
              {m.role === "bot" && <div style={{ fontSize: 10, color: "#555", marginBottom: 4, fontWeight: 700, paddingLeft: 2 }}>봇</div>}

              {m.isImage && m.imgSrc && (
                <div style={{ maxWidth: 180, borderRadius: 10, overflow: "hidden", border: "1px solid #333", marginBottom: 4 }}>
                  <img src={m.imgSrc} alt="" style={{ width: "100%", display: "block" }} />
                </div>
              )}

              {m.promptData ? (
                <div style={{ background: "#161616", borderRadius: 12, padding: "14px 16px", maxWidth: "92%", border: "1px solid #282828" }}>
                  {m.instruction && <div style={{ fontSize: 13, lineHeight: 1.65, color: "#bbb", marginBottom: 10, whiteSpace: "pre-wrap" }}>{m.instruction}</div>}
                  <PromptBlock code={m.promptData.code} title={m.promptData.title} />
                </div>
              ) : (
                <div style={{
                  background: m.role === "user" ? "#c9553a" : "#1a1a1a",
                  color: m.role === "user" ? "#fff" : "#ccc",
                  padding: m.isImage ? "6px 14px" : "12px 16px",
                  borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                  maxWidth: "85%", fontSize: 13.5, lineHeight: 1.65,
                  whiteSpace: "pre-wrap", wordBreak: "break-word",
                  border: m.role === "user" ? "none" : "1px solid #252525",
                }}>
                  {m.isLoading ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                      <span className="pulseDot" />{m.content}
                    </span>
                  ) : m.content}
                </div>
              )}

              {m.showLinks && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  {[
                    { name: "Pinterest", url: "https://kr.pinterest.com/", icon: "📌" },
                    { name: "Adobe Stock", url: "https://stock.adobe.com/kr", icon: "🎨" },
                    { name: "Freepik", url: "https://www.freepik.com/search?format=search&query=PPT", icon: "🖼" },
                  ].map(s => (
                    <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" style={{
                      background: "#1e1e1e", color: "#ddd", padding: "10px 16px", borderRadius: 8,
                      fontSize: 13, fontWeight: 600, textDecoration: "none", border: "1px solid #333",
                      display: "inline-flex", alignItems: "center", gap: 6, transition: "all .15s",
                    }}>
                      <span>{s.icon}</span> {s.name} <span style={{ color: "#666", fontSize: 11 }}>↗</span>
                    </a>
                  ))}
                </div>
              )}

              {m.showUpload && (
                <button onClick={() => fileRef.current?.click()} style={{
                  marginTop: 8, background: "#1e1e1e", border: "1.5px dashed #444",
                  borderRadius: 10, padding: "14px 20px", cursor: "pointer",
                  color: "#aaa", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 8,
                }}>
                  <span style={{ fontSize: 20 }}>🖼</span> 이미지 업로드
                </button>
              )}

              {m.showRestart && (
                <button onClick={handleRestart} style={{
                  marginTop: 6, background: "transparent", border: "1px solid #c9553a",
                  borderRadius: 8, padding: "8px 18px", cursor: "pointer",
                  color: "#c9553a", fontSize: 12.5, fontWeight: 700,
                }}>새 PPT 만들기</button>
              )}
            </div>
          ))}

          {slideChips && !loading && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12, paddingLeft: 2 }}>
              {slideChips.map(n => (
                <button key={n} onClick={() => handleChip(String(n))} style={{
                  background: "#1e1e1e", border: "1px solid #333", borderRadius: 20,
                  padding: "7px 18px", color: "#ddd", fontSize: 13, fontWeight: 600, cursor: "pointer",
                }}>{n}장</button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{ borderTop: "1px solid #222", background: "#131313", padding: "12px 16px", flexShrink: 0 }}>
        <div style={{ maxWidth: 640, margin: "0 auto", display: "flex", gap: 8, alignItems: "center" }}>
          <input type="file" ref={fileRef} accept="image/*" style={{ display: "none" }}
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />

          {(flow === F.WAIT_IMG || flow === F.DONE) ? (
            <button onClick={() => fileRef.current?.click()} style={{
              flex: 1, background: "#1a1a1a", border: "1.5px dashed #444",
              borderRadius: 10, padding: "14px", color: "#888", fontSize: 13,
              fontWeight: 600, cursor: "pointer", textAlign: "center",
            }}>🖼 이미지를 업로드하세요</button>
          ) : (
            <>
              <input
                ref={inputRef} value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder={
                  flow === F.ASK_AUD ? "발표 대상을 입력하세요..." :
                  flow === F.ASK_OBJ ? "발표 목적을 입력하세요..." :
                  flow === F.ASK_OUT ? "핵심 결과를 입력하세요..." :
                  flow === F.ASK_TONE ? "톤 & 스타일을 입력하세요..." :
                  flow === F.ASK_SLIDE ? "슬라이드 수 (20~60)..." :
                  "메시지를 입력하세요..."
                }
                disabled={loading}
                style={{
                  flex: 1, background: "#1a1a1a", border: "1px solid #2a2a2a",
                  borderRadius: 10, padding: "12px 16px", color: "#e0ddd6",
                  fontSize: 14, outline: "none",
                }}
              />
              <button onClick={() => handleSend()} disabled={loading || !input.trim()} style={{
                background: input.trim() && !loading ? "#c9553a" : "#2a2a2a",
                border: "none", borderRadius: 10, width: 44, height: 44,
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: input.trim() && !loading ? "pointer" : "default",
                flexShrink: 0,
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={input.trim() && !loading ? "#fff" : "#555"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; background: #0e0e0e; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .pulseDot {
          width: 8px; height: 8px; border-radius: 50%; background: #c9553a;
          animation: pulse 1s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: .4; transform: scale(.8); }
          50% { opacity: 1; transform: scale(1.1); }
        }
        input::placeholder { color: #555; }
        button:hover { filter: brightness(1.1); }
        pre::-webkit-scrollbar, div::-webkit-scrollbar { width: 5px; height: 5px; }
        pre::-webkit-scrollbar-thumb, div::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
      `}</style>
    </div>
  );
}
