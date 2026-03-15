import React, { useMemo, useState } from "react";

type Difficulty = "easy" | "medium" | "hard";
type QuestionType = "single" | "multiple" | "true_false" | "short_text";

type Question = {
  id: string;
  title: string;
  options: string[];
  difficulty: Difficulty;
  type: QuestionType;
  answerIndex?: number;        // for single
  answerIndexes?: number[];    // for multiple
  answerBoolean?: boolean;     // for true/false
  answerText?: string;         // for short text
};

const uid = () => {
  const c = typeof crypto !== "undefined" ? crypto : undefined;
  if (c && "randomUUID" in c) {
    return (c as Crypto & { randomUUID: () => string }).randomUUID();
  }
  return Math.random().toString(36).slice(2);
};

const makeQuestion = (index: number): Question => ({
  id: uid(),
  title: `Question ${index}`,
  options: ["Option 1", "Option 2", "Option 3", "Option 4"],
  difficulty: "easy",
  type: "single",
  answerIndexes: [],
  answerText: "",
});

const styles: Record<string, React.CSSProperties> = {
  page: {
    maxWidth: 820,
    margin: "24px auto",
    padding: "16px",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    color: "#245fe7",
  },
  card: {
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    padding: "16px",
    marginBottom: "16px",
    background: "#fff",
    boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
  },
  label: { fontSize: 13, fontWeight: 600, marginBottom: 6, display: "block" },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    outline: "none",
  },
  row: { display: "flex", gap: 12, flexWrap: "wrap" },
  optionRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  select: {
    minWidth: 150,
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    fontSize: 14,
  },
  button: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid transparent",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 14,
  },
  addBtn: { background: "#0ea5e9", color: "#fff" },
  shareBtn: { background: "#10b981", color: "#fff" },
  deleteBtn: { background: "#ef4444", color: "#fff" },
  progressShell: {
    width: "100%",
    background: "#e2e8f0",
    borderRadius: 999,
    height: 12,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    background: "linear-gradient(90deg,#0ea5e9,#6366f1)",
    transition: "width 180ms ease",
  },
};

const QuestionForm: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [shareLink, setShareLink] = useState<string | null>(null);

  const isAnswered = (q: Question) => {
    switch (q.type) {
      case "single":
        return q.answerIndex !== undefined;
      case "multiple":
        return !!(q.answerIndexes && q.answerIndexes.length);
      case "true_false":
        return q.answerBoolean !== undefined;
      case "short_text":
        return !!(q.answerText && q.answerText.trim().length);
      default:
        return false;
    }
  };

  const answeredCount = questions.filter(isAnswered).length;
  const progress = useMemo(() => {
    if (!questions.length) return 0;
    return Math.round((answeredCount / questions.length) * 100);
  }, [answeredCount, questions.length]);

  const updateQuestion = (id: string, updater: (q: Question) => Question) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? updater(q) : q)));
  };

  const handleTitleChange = (id: string, value: string) =>
    updateQuestion(id, (q) => ({ ...q, title: value }));

  const handleDifficultyChange = (id: string, value: Difficulty) =>
    updateQuestion(id, (q) => ({ ...q, difficulty: value }));

  const handleTypeChange = (id: string, value: QuestionType) =>
    updateQuestion(id, (q) => {
      if (value === "true_false") {
        return {
          ...q,
          type: value,
          options: ["True", "False"],
          answerIndex: undefined,
          answerIndexes: [],
          answerBoolean: undefined,
          answerText: "",
        };
      }
      if (value === "short_text") {
        return {
          ...q,
          type: value,
          options: [],
          answerIndex: undefined,
          answerIndexes: [],
          answerBoolean: undefined,
          answerText: "",
        };
      }
      // single or multiple
      const opts =
        q.options && q.options.length >= 4
          ? q.options.slice(0, 4)
          : ["Option 1", "Option 2", "Option 3", "Option 4"];
      return {
        ...q,
        type: value,
        options: opts,
        answerIndex: undefined,
        answerIndexes: [],
        answerBoolean: undefined,
        answerText: "",
      };
    });

  const handleOptionChange = (id: string, optionIndex: number, value: string) => {
    updateQuestion(id, (q) => {
      const options = [...q.options];
      options[optionIndex] = value;
      return { ...q, options };
    });
  };

  const handleAnswerSingle = (id: string, answerIndex: number) =>
    updateQuestion(id, (q) => ({ ...q, answerIndex }));

  const handleAnswerMultiple = (id: string, idx: number) =>
    updateQuestion(id, (q) => {
      const current = q.answerIndexes || [];
      const next = current.includes(idx)
        ? current.filter((i) => i !== idx)
        : [...current, idx];
      return { ...q, answerIndexes: next };
    });

  const handleAnswerBoolean = (id: string, val: boolean) =>
    updateQuestion(id, (q) => ({ ...q, answerBoolean: val }));

  const handleAnswerText = (id: string, val: string) =>
    updateQuestion(id, (q) => ({ ...q, answerText: val }));

  const addQuestion = () => {
    setQuestions((prev) => [...prev, makeQuestion(prev.length + 1)]);
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleShare = () => {
    if (!questions.length) {
      setShareLink(null);
      return;
    }
    const payload = questions.map(({ id, ...rest }) => rest);
    const encoded = encodeURIComponent(JSON.stringify(payload));
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://your-domain.com";
    const link = `${origin}/form?q=${encoded}`;
    setShareLink(link);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(link).catch(() => undefined);
    }
  };

  return (
    <div style={styles.page}>
      <h2 style={{ marginBottom: 10 }}>Build Questions</h2>

      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Progress</span>
          <span style={{ fontSize: 13 }}>{progress}%</span>
        </div>
        <div style={styles.progressShell}>
          <div style={{ ...styles.progressBar, width: `${progress}%` }} />
        </div>
        <div style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>
          {answeredCount} of {questions.length || 0} answered
        </div>
      </div>

      {questions.map((q, qIdx) => (
        <div key={q.id} style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Question {qIdx + 1}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <span
                style={{
                  padding: "6px 10px",
                  borderRadius: 999,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              >
                {q.difficulty.toUpperCase()}
              </span>
              <button
                type="button"
                style={{ ...styles.button, ...styles.deleteBtn }}
                onClick={() => deleteQuestion(q.id)}
              >
                Delete
              </button>
            </div>
          </div>

          <div style={styles.row}>
            <div style={{ flex: "1 1 220px" }}>
              <label style={styles.label}>Question type</label>
              <select
                style={styles.select}
                value={q.type}
                onChange={(e) => handleTypeChange(q.id, e.target.value as QuestionType)}
              >
                <option value="single">Single choice</option>
                <option value="multiple">Multiple choice</option>
                <option value="true_false">True / False</option>
                <option value="short_text">Short text</option>
              </select>
            </div>

            <div style={{ flex: "1 1 220px" }}>
              <label style={styles.label}>Difficulty</label>
              <select
                style={styles.select}
                value={q.difficulty}
                onChange={(e) => handleDifficultyChange(q.id, e.target.value as Difficulty)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <label style={{ ...styles.label, marginTop: 12 }}>Title</label>
          <input
            style={{ ...styles.input, marginBottom: 12 }}
            placeholder="Enter the question prompt"
            value={q.title}
            onChange={(e) => handleTitleChange(q.id, e.target.value)}
          />

          {["single", "multiple"].includes(q.type) && (
            <div style={{ marginTop: 14 }}>
              <label style={styles.label}>Options (set the correct answer)</label>
              {q.options.map((opt, idx) => (
                <div key={idx} style={styles.optionRow}>
                  {q.type === "single" ? (
                    <input
                      type="radio"
                      name={`answer-${q.id}`}
                      checked={q.answerIndex === idx}
                      onChange={() => handleAnswerSingle(q.id, idx)}
                      aria-label={`Set option ${idx + 1} as answer`}
                    />
                  ) : (
                    <input
                      type="checkbox"
                      name={`answer-multi-${q.id}-${idx}`}
                      checked={q.answerIndexes?.includes(idx) || false}
                      onChange={() => handleAnswerMultiple(q.id, idx)}
                      aria-label={`Toggle option ${idx + 1} as correct`}
                    />
                  )}
                  <input
                    style={{ ...styles.input, flex: 1 }}
                    placeholder={`Option ${idx + 1}`}
                    value={opt}
                    onChange={(e) => handleOptionChange(q.id, idx, e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}

          {q.type === "true_false" && (
            <div style={{ marginTop: 14 }}>
              <label style={styles.label}>Select the correct value</label>
              {q.options.map((opt, idx) => (
                <div key={idx} style={styles.optionRow}>
                  <input
                    type="radio"
                    name={`answer-bool-${q.id}`}
                    checked={q.answerBoolean === (idx === 0)}
                    onChange={() => handleAnswerBoolean(q.id, idx === 0)}
                    aria-label={`Set ${opt} as answer`}
                  />
                  <span style={{ fontSize: 14 }}>{opt}</span>
                </div>
              ))}
            </div>
          )}

          {q.type === "short_text" && (
            <div style={{ marginTop: 14 }}>
              <label style={styles.label}>Expected answer</label>
              <input
                style={styles.input}
                placeholder="Enter the expected short text answer"
                value={q.answerText ?? ""}
                onChange={(e) => handleAnswerText(q.id, e.target.value)}
              />
            </div>
          )}
        </div>
      ))}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" style={{ ...styles.button, ...styles.addBtn }} onClick={addQuestion}>
          + Add question
        </button>

        <button
          type="button"
          style={{ ...styles.button, ...styles.shareBtn }}
          onClick={handleShare}
          disabled={!questions.length}
        >
          Send link
        </button>
      </div>

      {shareLink && (
        <div
          style={{
            marginTop: 14,
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
            fontSize: 13,
            wordBreak: "break-all",
          }}
        >
          Shareable link: {shareLink}
          <div style={{ color: "#16a34a", marginTop: 4, fontSize: 12 }}>
            (Copied to clipboard if your browser allows it.)
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionForm;
