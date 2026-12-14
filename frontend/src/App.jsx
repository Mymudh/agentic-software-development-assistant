import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

/* Design size of the hero illustration. It is scaled to fit its column,
   so it can never cross the border at any screen size or zoom level. */
const VISUAL_W = 640;
const VISUAL_H = 580;

const features = [
  {
    id: "generate",
    icon: "</>",
    title: "Generate Code",
    text: "Describe what you want to build and let the AI create the solution.",
    action: "Generate"
  },
  {
    id: "analyze",
    icon: "⌕",
    title: "Analyze Code",
    text: "Review code for bugs, quality issues, performance and improvements.",
    action: "Analyze"
  },
  {
    id: "fix",
    icon: "✦",
    title: "Fix Errors",
    text: "Paste an error or broken code and get an intelligent correction.",
    action: "Fix Code"
  },
  {
    id: "build",
    icon: "🚀",
    title: "Build Faster",
    text: "Turn ideas into working applications with an AI coding workflow.",
    action: "Generate"
  }
];

const examples = [
  "Build a FastAPI REST API with authentication",
  "Build a React dashboard with a sidebar",
  "Fix this Python code and explain the error",
  "Create a machine learning prediction API",
  "Build a RAG chatbot using FastAPI",
  "Create a PostgreSQL CRUD API"
];

const faqs = [
  {
    question: "What is AI Coding Agent?",
    answer:
      "AI Coding Agent is an intelligent development workspace designed to help you generate, analyze, debug and improve software using AI."
  },
  {
    question: "Can I generate complete code?",
    answer:
      "Yes. Describe the application or feature you want to build and the coding workspace can send the request to your AI backend."
  },
  {
    question: "Can I analyze existing code?",
    answer:
      "Yes. Select Analyze and provide the code or problem you want the AI to inspect."
  },
  {
    question: "Can the agent fix errors?",
    answer:
      "Yes. Select Fix Code, provide the broken code or error message, and the AI can return an explanation and corrected solution."
  },
  {
    question: "Does the frontend connect to FastAPI?",
    answer:
      "Yes. The frontend is configured to communicate with the FastAPI backend running on port 8000 during local development."
  },
  {
    question: "Can this project be deployed?",
    answer:
      "Yes. The React frontend can be deployed separately from the FastAPI backend."
  }
];


function renderInlineMarkdown(text, keyPrefix) {
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code className="response-inline-code" key={`${keyPrefix}-${index}`}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={`${keyPrefix}-${index}`}>{part.slice(2, -2)}</strong>;
    }

    return <React.Fragment key={`${keyPrefix}-${index}`}>{part}</React.Fragment>;
  });
}

function FormattedResponse({ content }) {
  const source = String(content || "").replace(/\r\n/g, "\n").trim();
  const lines = source.split("\n");
  const blocks = [];
  let paragraph = [];
  let listItems = [];
  let listType = "";
  let codeLines = [];
  let codeLanguage = "";
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(
        <p className="response-paragraph" key={`p-${blocks.length}`}>
          {renderInlineMarkdown(paragraph.join(" "), `p-${blocks.length}`)}
        </p>
      );
      paragraph = [];
    }
  };

  const flushList = () => {
    if (!listItems.length) return;
    const Tag = listType === "ordered" ? "ol" : "ul";
    blocks.push(
      <Tag className="response-list" key={`list-${blocks.length}`}>
        {listItems.map((item, index) => (
          <li key={index}>{renderInlineMarkdown(item, `li-${blocks.length}-${index}`)}</li>
        ))}
      </Tag>
    );
    listItems = [];
    listType = "";
  };

  const flushCode = () => {
    const code = codeLines.join("\n").replace(/\n+$/, "");
    blocks.push(
      <div className="response-code-card" key={`code-${blocks.length}`}>
        <div className="response-code-header">
          <span>{codeLanguage || "CODE"}</span>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(code)}
            aria-label="Copy code block"
          >
            Copy code
          </button>
        </div>
        <pre className="response-code-pre"><code>{code}</code></pre>
      </div>
    );
    codeLines = [];
    codeLanguage = "";
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (line.startsWith("```")) {
      if (!inCode) {
        flushParagraph();
        flushList();
        inCode = true;
        codeLanguage = line.slice(3).trim();
      } else {
        flushCode();
        inCode = false;
      }
      return;
    }

    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(
        React.createElement(
          `h${Math.min(heading[1].length + 1, 4)}`,
          { className: "response-heading", key: `h-${blocks.length}` },
          renderInlineMarkdown(heading[2], `h-${blocks.length}`)
        )
      );
      return;
    }

    const unordered = line.match(/^[-*•]\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const nextType = ordered ? "ordered" : "unordered";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push((unordered || ordered)[1]);
      return;
    }

    flushList();
    paragraph.push(line);
  });

  flushParagraph();
  flushList();

  if (inCode) flushCode();

  return <div className="formatted-response">{blocks}</div>;
}

function App() {
  const [activeTab, setActiveTab] = useState("generate");
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  /* ---------- Hero illustration: scale to fit its column ---------- */
  const visualFrameRef = useRef(null);
  const [visualScale, setVisualScale] = useState(1);

  useLayoutEffect(() => {
    const el = visualFrameRef.current;
    if (!el) return;

    const update = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setVisualScale(Math.min(1, width / VISUAL_W));
      }
    };

    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen(true);

        setTimeout(() => {
          document.getElementById("global-search")?.focus();
        }, 50);
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        setSearch("");
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  /* ---------- Scroll performance: pause looping animations while scrolling ---------- */
  useEffect(() => {
    const root = document.documentElement;
    let timer;

    const onScroll = () => {
      root.classList.add("is-scrolling");
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove("is-scrolling"), 120);
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
      root.classList.remove("is-scrolling");
    };
  }, []);

  const filteredResults = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return [
        ...features.map((item) => ({
          type: "feature",
          title: item.title,
          text: item.text,
          id: item.id
        })),
        {
          type: "section",
          title: "AI Workspace",
          text: "Open the coding workspace"
        },
        {
          type: "section",
          title: "Frequently Asked Questions",
          text: "Open documentation and FAQ"
        }
      ];
    }

    return [
      ...features
        .filter(
          (item) =>
            item.title.toLowerCase().includes(query) ||
            item.text.toLowerCase().includes(query)
        )
        .map((item) => ({
          type: "feature",
          title: item.title,
          text: item.text,
          id: item.id
        })),
      ...examples
        .filter((item) => item.toLowerCase().includes(query))
        .map((item) => ({
          type: "example",
          title: item,
          text: "Example coding request"
        })),
      ...faqs
        .filter(
          (item) =>
            item.question.toLowerCase().includes(query) ||
            item.answer.toLowerCase().includes(query)
        )
        .map((item) => ({
          type: "faq",
          title: item.question,
          text: item.answer
        }))
    ];
  }, [search]);

  function scrollToSection(id) {
    const element = document.getElementById(id);

    if (element) {
      element.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start"
      });
    }

    setMobileMenu(false);
  }

  function openWorkspace(tab = "generate") {
    setActiveTab(tab);
    scrollToSection("workspace");
  }

  function selectSearchResult(result) {
    setSearchOpen(false);

    if (result.type === "feature") {
      openWorkspace(result.id);
      return;
    }

    if (result.type === "example") {
      setPrompt(result.title);
      setActiveTab("generate");
      scrollToSection("workspace");
      return;
    }

    if (result.type === "faq") {
      scrollToSection("faq");
      return;
    }

    if (result.type === "section") {
      if (result.title === "AI Workspace") {
        scrollToSection("workspace");
      } else {
        scrollToSection("faq");
      }
    }
  }

  function chooseExample(example) {
    setPrompt(example);
    setActiveTab("generate");
    scrollToSection("workspace");
  }

  function clearWorkspace() {
    setPrompt("");
    setResponse("");
  }

  async function runAgent() {
    if (!prompt.trim()) {
      setResponse("Please describe what you want the AI coding agent to do.");
      return;
    }

    setLoading(true);
    setResponse("");

    const endpoint =
      activeTab === "generate"
        ? "/generate"
        : activeTab === "analyze"
          ? "/analyze"
          : "/fix";

    try {
      const result = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: prompt.trim()
        })
      });

      if (!result.ok) {
        const errorText = await result.text();
        throw new Error(errorText || `Backend returned ${result.status}`);
      }

      if (!result.body) {
        throw new Error("Streaming is not supported by this browser response.");
      }

      const reader = result.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = "";
      let pendingText = "";
      let flushTimer = null;

      const flush = () => {
        if (pendingText) {
          fullResponse += pendingText;
          pendingText = "";
          setResponse(fullResponse);
        }
        flushTimer = null;
      };

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          pendingText += decoder.decode(value, { stream: true });

          if (!flushTimer) {
            flushTimer = window.setTimeout(flush, 35);
          }
        }

        pendingText += decoder.decode();
        if (flushTimer) window.clearTimeout(flushTimer);
        flush();

        if (!fullResponse.trim()) {
          setResponse("The AI returned an empty response. Please try again.");
        }
      } finally {
        if (flushTimer) window.clearTimeout(flushTimer);
        reader.releaseLock();
      }
    } catch (error) {
      setResponse(
        `Unable to complete this request.

Backend:
${API_URL}

Requested operation:
${activeTab}

Error:
${error.message}

Check that your FastAPI backend is running and that VITE_API_URL points to the deployed backend.`
      );
    } finally {
      setLoading(false);
    }
  }

  function handlePromptKey(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      runAgent();
    }
  }

  return (
    <div className="app">
      {/* =====================================================
          WORKSPACE SECTION — one clean, consistent style block
          ===================================================== */}
      <style>{`
        .workspace-section.enhanced-workspace {
          position: relative;
          overflow: visible;
        }

        /* ---------- Section heading ---------- */
        .enhanced-workspace .workspace-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 32px;
          margin-bottom: 32px;
        }

        .enhanced-workspace .workspace-top h2 {
          max-width: 820px;
          margin: 12px 0 14px;
          font-size: clamp(34px, 4.4vw, 52px);
          line-height: 1.08;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: #f4f7ff;
          background: none;
          -webkit-text-fill-color: currentColor;
        }

        .enhanced-workspace .workspace-top p {
          max-width: 640px;
          margin: 0;
          font-size: 16px;
          line-height: 1.7;
          color: #8e9bb7;
        }

        .workspace-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .workspace-clear {
          min-height: 40px;
          padding: 0 16px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.03);
          color: #b4bfd6;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: color .2s ease, border-color .2s ease, background .2s ease;
        }

        .workspace-clear:hover {
          color: #fff;
          border-color: rgba(120, 135, 255, 0.5);
          background: rgba(120, 135, 255, 0.08);
        }

        /* ---------- Main card ---------- */
        .professional-workspace-card {
          display: grid;
          grid-template-columns: 240px minmax(0, 1fr);
          min-height: 720px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 18px;
          background: #0a0f1d;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        }

        /* ---------- Sidebar ---------- */
        .professional-sidebar {
          padding: 24px 16px;
          border-right: 1px solid rgba(255, 255, 255, 0.07);
          background: #080c18;
        }

        .professional-sidebar-label {
          padding: 0 12px 12px;
          color: #6b7894;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
        }

        .professional-tab {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 46px;
          margin-bottom: 6px;
          padding: 0 12px;
          border: 1px solid transparent;
          border-radius: 10px;
          background: transparent;
          color: #98a5bf;
          text-align: left;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: color .2s ease, background .2s ease, border-color .2s ease;
        }

        .professional-tab:hover {
          color: #e8edff;
          background: rgba(255, 255, 255, 0.04);
        }

        .professional-tab.active {
          color: #fff;
          border-color: rgba(110, 123, 255, 0.38);
          background: rgba(99, 112, 255, 0.14);
        }

        .professional-tab-icon {
          width: 28px;
          height: 28px;
          flex: 0 0 28px;
          display: grid;
          place-items: center;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.06);
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
        }

        .professional-tab.active .professional-tab-icon {
          background: #5b6cff;
          color: #fff;
        }

        .professional-divider {
          height: 1px;
          margin: 18px 12px 20px;
          background: rgba(255, 255, 255, 0.07);
        }

        .professional-example {
          width: 100%;
          padding: 9px 12px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #8693ad;
          text-align: left;
          font-size: 12.5px;
          line-height: 1.5;
          cursor: pointer;
          transition: color .2s ease, background .2s ease;
        }

        .professional-example:hover {
          color: #dbe3f7;
          background: rgba(255, 255, 255, 0.04);
        }

        /* ---------- Main column ---------- */
        .professional-main {
          min-width: 0;
          display: flex;
          flex-direction: column;
          background: #0a0f1d;
        }

        .professional-toolbar {
          min-height: 68px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 0 28px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .toolbar-left,
        .toolbar-right {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .toolbar-title {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #f1f4ff;
          font-size: 15px;
          font-weight: 700;
        }

        .toolbar-live {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #34d399;
        }

        .toolbar-chip {
          padding: 5px 10px;
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.03);
          color: #8f9cb7;
          font-size: 11px;
          font-weight: 600;
        }

        .toolbar-model {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 6px 12px;
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.03);
          color: #b4bfd6;
          font-size: 12px;
          font-weight: 600;
        }

        /* ---------- Request editor ---------- */
        .workspace-editor {
          padding: 26px 28px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .editor-topline {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .editor-label {
          color: #8693ad;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
        }

        .editor-hint {
          color: #6b7894;
          font-size: 12px;
        }

        .ai-prompt-composer {
          width: 100%;
          padding: 14px 16px 12px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 14px;
          background: #070b16;
          transition: border-color .2s ease, box-shadow .2s ease;
        }

        .ai-prompt-composer:focus-within {
          border-color: rgba(110, 123, 255, 0.7);
          box-shadow: 0 0 0 3px rgba(99, 112, 255, 0.14);
        }

        .professional-textarea {
          display: block;
          width: 100%;
          min-height: 88px;
          max-height: 260px;
          padding: 4px 2px 10px;
          resize: vertical;
          border: 0;
          outline: 0;
          background: transparent;
          color: #eef2ff;
          font-family: "JetBrains Mono", "Cascadia Code", Consolas, monospace;
          font-size: 14px;
          line-height: 1.65;
        }

        .professional-textarea::placeholder {
          color: #6b7894;
        }

        .ai-composer-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 10px;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
        }

        .ai-composer-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #7f8ca8;
          font-size: 12px;
        }

        .ai-composer-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #8b7cff;
        }

        .ai-composer-divider {
          color: #46536d;
        }

        .run-agent-button {
          min-width: 92px;
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0 18px;
          border: 0;
          border-radius: 10px;
          background: #5b6cff;
          color: #fff;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: background .2s ease, transform .2s ease;
        }

        .run-agent-button span {
          font-size: 16px;
          line-height: 1;
        }

        .run-agent-button:hover:not(:disabled) {
          background: #6b7aff;
          transform: translateY(-1px);
        }

        .run-agent-button:disabled {
          opacity: 0.65;
          cursor: wait;
        }

        .workspace-template-row {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 14px;
          padding-bottom: 2px;
          overflow-x: auto;
        }

        .workspace-template-label {
          flex-shrink: 0;
          margin-right: 2px;
          color: #6b7894;
          font-size: 12px;
          font-weight: 600;
        }

        .workspace-template {
          flex-shrink: 0;
          padding: 7px 12px;
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.025);
          color: #9aa7c1;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: color .2s ease, border-color .2s ease, background .2s ease;
        }

        .workspace-template:hover {
          color: #e5ebff;
          border-color: rgba(110, 123, 255, 0.45);
          background: rgba(99, 112, 255, 0.1);
        }

        /* ---------- Response panel ---------- */
        .response-panel {
          flex: 1;
          min-height: 320px;
          display: flex;
          flex-direction: column;
          padding: 22px 28px 28px;
        }

        .response-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .response-label {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #8693ad;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
        }

        .response-live {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #a78bfa;
        }

        .response-copy {
          padding: 6px 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.03);
          color: #98a5bf;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: color .2s ease, border-color .2s ease;
        }

        .response-copy:hover {
          color: #fff;
          border-color: rgba(120, 135, 255, 0.45);
        }

        .professional-response-box {
          flex: 1;
          min-height: 270px;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 22px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          background: #060a14;
        }

        .workspace-empty {
          height: 100%;
          min-height: 230px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 8px;
          text-align: center;
        }

        .workspace-empty-orb {
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          margin-bottom: 8px;
          border: 1px solid rgba(120, 135, 255, 0.28);
          border-radius: 14px;
          background: rgba(99, 112, 255, 0.12);
          color: #b9c3ff;
          font-size: 15px;
          font-weight: 800;
        }

        .workspace-empty strong {
          color: #d5dcf0;
          font-size: 15px;
          font-weight: 600;
        }

        .workspace-empty span {
          max-width: 420px;
          color: #7a87a3;
          font-size: 13px;
          line-height: 1.6;
        }

        .workspace-loading {
          height: 100%;
          min-height: 230px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
        }

        .workspace-loading-orb {
          width: 48px;
          height: 48px;
          position: relative;
          display: grid;
          place-items: center;
          border-radius: 14px;
          background: #5b6cff;
          color: #fff;
          font-weight: 800;
          animation: workspaceFloat 1.7s ease-in-out infinite;
        }

        .workspace-loading-copy strong {
          display: block;
          margin-bottom: 4px;
          color: #e2e8fa;
          font-size: 14px;
          font-weight: 600;
        }

        .workspace-loading-copy span {
          color: #7a87a3;
          font-size: 13px;
        }

        @keyframes workspaceFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }

        /* ---------- Keyboard focus ---------- */
        .professional-tab:focus-visible,
        .professional-example:focus-visible,
        .workspace-template:focus-visible,
        .workspace-clear:focus-visible,
        .response-copy:focus-visible,
        .run-agent-button:focus-visible {
          outline: 2px solid #8b97ff;
          outline-offset: 2px;
        }

        /* ---------- Responsive ---------- */
        @media (max-width: 900px) {
          .enhanced-workspace .workspace-top {
            flex-direction: column;
            align-items: flex-start;
          }

          .professional-workspace-card {
            grid-template-columns: 1fr;
          }

          .professional-sidebar {
            display: flex;
            gap: 8px;
            padding: 12px;
            overflow-x: auto;
            border-right: 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.07);
          }

          .professional-sidebar-label,
          .professional-sidebar .professional-example,
          .professional-divider {
            display: none;
          }

          .professional-tab {
            width: auto;
            flex: 1 0 auto;
            margin: 0;
            justify-content: center;
          }
        }

        @media (max-width: 620px) {
          .enhanced-workspace .workspace-top h2 {
            font-size: 34px;
          }

          .professional-toolbar {
            padding: 0 16px;
          }

          .toolbar-chip {
            display: none;
          }

          .workspace-editor,
          .response-panel {
            padding-left: 16px;
            padding-right: 16px;
          }

          .workspace-actions {
            width: 100%;
          }

          .workspace-clear {
            width: 100%;
          }
        }
      `}</style>

      {/* =====================================================
          QUICK SEARCH SECTION
          ===================================================== */}
      <style>{`
        .search-section {
          position: relative;
          z-index: 20;
          padding: 54px 9% 72px !important;
        }

        .search-heading {
          max-width: 680px;
          margin: 0 auto 18px;
          text-align: center;
        }

        .search-heading h2 {
          margin: 8px 0 0 !important;
          font-size: clamp(28px, 3vw, 40px) !important;
          line-height: 1.05 !important;
          font-weight: 800 !important;
          letter-spacing: -.035em !important;
        }

        .search-wrapper {
          position: relative;
          width: min(360px, 100%);
          height: 38px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 9px 0 11px;
          border: 1px solid rgba(117,139,255,.22);
          border-radius: 10px;
          background: linear-gradient(145deg, rgba(13,19,36,.94), rgba(6,10,21,.96));
          box-shadow: 0 8px 22px rgba(0,0,0,.22);
          transition: border-color .22s ease, box-shadow .22s ease;
        }

        .search-wrapper:focus-within {
          border-color: rgba(111,137,255,.62);
          box-shadow: 0 0 0 3px rgba(91,92,255,.08);
        }

        .search-icon {
          width: 20px;
          height: 20px;
          display: grid;
          place-items: center;
          flex: 0 0 20px;
          border: 1px solid rgba(103,135,255,.18);
          border-radius: 8px;
          background: rgba(84,111,221,.10);
          color: #79a0ff;
          font-size: 12px !important;
        }

        .search-wrapper input {
          min-width: 0;
          flex: 1;
          height: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: #eaf0ff;
          font-size: 11px;
          font-weight: 550;
        }

        .search-wrapper input::placeholder {
          color: #5e6d8a;
        }

        .search-shortcut {
          padding: 3px 6px !important;
          border: 1px solid rgba(255,255,255,.08) !important;
          border-radius: 7px !important;
          background: rgba(255,255,255,.025) !important;
          color: #697791 !important;
          font-size: 8px !important;
          white-space: nowrap;
        }

        .search-clear {
          width: 22px;
          height: 22px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 7px;
          background: transparent;
          color: #71809b;
          cursor: pointer;
          font-size: 14px;
        }

        .search-clear:hover {
          color: white;
          background: rgba(255,255,255,.05);
        }

        .search-results {
          width: min(360px, 100%);
          max-height: 320px;
          overflow: auto;
          margin: 10px auto 0;
          padding: 8px;
          border: 1px solid rgba(117,139,255,.18);
          border-radius: 14px;
          background: rgba(6,10,21,.97);
          box-shadow: 0 25px 80px rgba(0,0,0,.42);
        }

        .search-results-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 7px 9px 9px;
          color: #61708d;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: .12em;
          font-weight: 800;
        }

        .search-results-top button {
          border: 0;
          background: transparent;
          color: #6f7d98;
          font-size: 10px;
          cursor: pointer;
        }

        .search-result {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px;
          border: 1px solid transparent;
          border-radius: 10px;
          background: transparent;
          color: white;
          text-align: left;
          cursor: pointer;
          transition: .18s ease;
        }

        .search-result:hover {
          border-color: rgba(102,125,255,.16);
          background: rgba(91,110,255,.08);
        }

        .result-icon {
          width: 28px;
          height: 28px;
          display: grid;
          place-items: center;
          flex: 0 0 28px;
          border-radius: 8px;
          background: rgba(88,108,219,.12);
          color: #7d9fff;
          font-size: 12px;
        }

        .result-content {
          min-width: 0;
          flex: 1;
        }

        .result-content strong,
        .result-content small {
          display: block;
        }

        .result-content strong {
          overflow: hidden;
          color: #dce5fb;
          font-size: 12px;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .result-content small {
          overflow: hidden;
          margin-top: 3px;
          color: #61708d;
          font-size: 10px;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .result-arrow {
          color: #6f91ff;
          font-size: 14px;
        }

        .no-results {
          padding: 34px 16px;
          text-align: center;
          color: #63708a;
        }

        .no-results > div {
          width: 34px;
          height: 34px;
          margin: 0 auto 10px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          background: rgba(88,108,219,.10);
          color: #7193ff;
        }

        .no-results strong,
        .no-results span {
          display: block;
        }

        .no-results strong {
          color: #aab6cf;
          font-size: 12px;
        }

        .no-results span {
          margin-top: 5px;
          font-size: 10px;
        }

        @media (max-width: 620px) {
          .search-section {
            padding-left: 5% !important;
            padding-right: 5% !important;
          }

          .search-wrapper {
            width: min(100%, 360px);
          }

          .search-shortcut {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          html {
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      {/* =====================================================
          FORMATTED AI RESPONSE
          ===================================================== */}
      <style>{`
        .professional-response-box {
          padding: 20px !important;
          overflow-x: hidden !important;
        }

        .formatted-response {
          width: 100%;
          color: #d8e1f2;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
          font-size: 14px;
          line-height: 1.75;
          overflow-wrap: anywhere;
        }

        .response-paragraph {
          margin: 0 0 14px;
          color: #cbd5e1;
          line-height: 1.8;
        }

        .response-heading {
          margin: 22px 0 10px;
          color: #f1f5ff;
          font-size: 17px;
          font-weight: 750;
          line-height: 1.4;
        }

        .response-heading:first-child {
          margin-top: 0;
        }

        .response-list {
          margin: 8px 0 16px;
          padding-left: 24px;
          color: #cbd5e1;
        }

        .response-list li {
          margin: 5px 0;
          padding-left: 4px;
        }

        .response-inline-code {
          padding: 2px 6px;
          border: 1px solid rgba(120,145,210,.18);
          border-radius: 5px;
          background: rgba(100,120,180,.12);
          color: #a9c5ff;
          font-family: "JetBrains Mono", "Cascadia Code", Consolas, monospace;
          font-size: .9em;
        }

        .response-code-card {
          margin: 14px 0 20px;
          overflow: hidden;
          border: 1px solid rgba(112,139,255,.2);
          border-radius: 12px;
          background: #080e1a;
        }

        .response-code-header {
          min-height: 36px;
          padding: 6px 11px 6px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border-bottom: 1px solid rgba(255,255,255,.07);
          background: rgba(255,255,255,.025);
          color: #91a4c5;
          font-size: 10px;
          font-weight: 750;
          letter-spacing: .8px;
          text-transform: uppercase;
        }

        .response-code-header button {
          padding: 5px 9px;
          border: 1px solid rgba(120,145,210,.2);
          border-radius: 6px;
          background: rgba(255,255,255,.04);
          color: #b8c7e3;
          font-size: 10px;
          cursor: pointer;
        }

        .response-code-header button:hover {
          border-color: rgba(112,139,255,.5);
          color: #fff;
        }

        .response-code-pre {
          margin: 0;
          padding: 16px 18px;
          overflow-x: auto;
          color: #dce7fa;
          background: transparent;
          font-family: "JetBrains Mono", "Cascadia Code", Consolas, monospace;
          font-size: 12px;
          line-height: 1.75;
          tab-size: 4;
          white-space: pre;
        }

        .response-code-pre code {
          font: inherit;
          color: inherit;
        }

        .formatted-response strong {
          color: #f3f6ff;
          font-weight: 700;
        }

        @media (max-width: 620px) {
          .professional-response-box {
            padding: 13px !important;
          }

          .formatted-response {
            font-size: 13px;
          }

          .response-code-pre {
            padding: 13px;
            font-size: 11px;
          }
        }
      `}</style>

      {/* =====================================================
          SCROLL PERFORMANCE
          ===================================================== */}
      <style>{`
        /* Pause all looping animations while the user is scrolling */
        .is-scrolling *,
        .is-scrolling *::before,
        .is-scrolling *::after {
          animation-play-state: paused !important;
        }

        /* Skip rendering of off-screen sections until they get near the viewport */
        .features-section,
        .engine-section,
        .faq-section,
        .search-section,
        .footer {
          content-visibility: auto;
          contain-intrinsic-size: auto 700px;
        }

        /* Isolate heavy layers so they don't force the whole page to repaint */
        .hero-visual,
        .professional-workspace-card {
          contain: layout paint;
        }
        .hero-visual { will-change: transform; }

        /* No scroll snapping (a common cause of "sticking" between slides) */
        html, body {
          scroll-snap-type: none !important;
          overscroll-behavior-y: none;
        }
      `}</style>

      <div className="background-grid" />
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />

      <header className="navbar">
        <div className="nav-inner">
          <button
            className="brand"
            onClick={() => scrollToSection("home")}
            aria-label="Go to home"
          >
            <span className="brand-logo">
              <span>AI</span>
            </span>

            <span className="brand-copy">
              <strong>AI Coding Agent</strong>
              <small>Intelligent coding workspace</small>
            </span>
          </button>

          <nav className={`nav-links ${mobileMenu ? "mobile-open" : ""}`}>
            <button
              className={activeTab === "generate" ? "nav-active" : ""}
              onClick={() => openWorkspace("generate")}
            >
              Generate
            </button>

            <button
              className={activeTab === "analyze" ? "nav-active" : ""}
              onClick={() => openWorkspace("analyze")}
            >
              Analyze
            </button>

            <button
              className={activeTab === "fix" ? "nav-active" : ""}
              onClick={() => openWorkspace("fix")}
            >
              Fix Code
            </button>

            <button onClick={() => scrollToSection("faq")}>
              Docs
            </button>
          </nav>

          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu((value) => !value)}
          >
            ☰
          </button>
        </div>
      </header>

      <main>
        <section id="home" className="hero">
          <div className="hero-content">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="spark">✦</span>
                AI-POWERED DEVELOPMENT
              </div>

              <h1>
                Build software
                <span> with intelligence.</span>
              </h1>

              <p>
                Generate, analyze, debug and improve code with an intelligent
                AI coding workspace designed for modern developers.
              </p>

              <div className="hero-actions">
                <button
                  className="primary-button"
                  onClick={() => openWorkspace("generate")}
                >
                  Start Coding
                  <span>→</span>
                </button>

                <button
                  className="secondary-button"
                  onClick={() => scrollToSection("features")}
                >
                  Explore Features
                </button>
              </div>

              <div className="hero-meta">
                <span>✓ AI Code Generation</span>
                <span>✓ Code Analysis</span>
                <span>✓ Error Fixing</span>
              </div>
            </div>

            {/* Frame takes the column's width; the illustration inside is
                drawn at its design size and scaled to fit exactly. */}
            <div
              className="hero-visual-frame"
              ref={visualFrameRef}
              style={{
                width: "100%",
                minWidth: 0,
                height: VISUAL_H * visualScale,
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-start"
              }}
            >
              <div
                className="hero-visual"
                style={{
                  flex: "none",
                  width: VISUAL_W,
                  maxWidth: "none",
                  height: VISUAL_H,
                  margin: 0,
                  transform: `scale(${visualScale})`,
                  transformOrigin: "top center"
                }}
              >
                <div className="visual-glow" />

                <div className="floating-chip chip-one">
                  <span>✦</span>
                  Code Generation
                </div>

                <div className="floating-chip chip-two">
                  <span>⌕</span>
                  AI Reasoning
                </div>

                <div className="floating-chip chip-three">
                  <span>✓</span>
                  Error Detection
                </div>

                <div className="code-orbit orbit-one" />
                <div className="code-orbit orbit-two" />

                <div className="agent-scene">
                  <div className="agent-platform">
                    <div className="platform-line line-one" />
                    <div className="platform-line line-two" />
                    <div className="platform-line line-three" />
                    <div className="platform-line line-four" />
                  </div>

                  <div className="agent-card">
                    <div className="window-bar">
                      <span />
                      <span />
                      <span />
                    </div>

                    <div className="code-line long" />
                    <div className="code-line medium" />
                    <div className="code-line short" />
                    <div className="code-line long second" />
                    <div className="code-line medium second" />
                    <div className="code-line short second" />

                    <div className="agent-pulse">
                      <div className="pulse-core">AI</div>
                      <div className="pulse-ring ring-one" />
                      <div className="pulse-ring ring-two" />
                      <div className="pulse-ring ring-three" />
                    </div>
                  </div>

                  <div className="floating-code-card">
                    <span className="mini-dot red" />
                    <span className="mini-dot yellow" />
                    <span className="mini-dot green" />

                    <div className="mini-code one" />
                    <div className="mini-code two" />
                    <div className="mini-code three" />
                    <div className="mini-code four" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-scroll">
            <span>SCROLL TO EXPLORE</span>
            <div className="scroll-line" />
          </div>
        </section>

        <section id="features" className="section features-section">
          <div className="section-heading">
            <div className="eyebrow">CAPABILITIES</div>

            <h2>
              Everything you need to
              <span> code smarter.</span>
            </h2>

            <p>
              One intelligent workspace for your complete development
              workflow.
            </p>
          </div>

          <div className="feature-grid">
            {features.map((feature, index) => (
              <button
                className="feature-card"
                key={feature.id}
                onClick={() => openWorkspace(feature.id)}
                style={{ "--delay": `${index * 80}ms` }}
              >
                <div className="feature-icon">{feature.icon}</div>

                <div className="feature-number">
                  0{index + 1}
                </div>

                <h3>{feature.title}</h3>

                <p>{feature.text}</p>

                <div className="feature-arrow">
                  →
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="section engine-section">
          <div className="engine-content">
            <div className="section-heading left">
              <div className="eyebrow">AI ENGINE</div>

              <h2>
                Designed for modern
                <span> AI development.</span>
              </h2>

              <p>
                The frontend connects to your FastAPI backend, where your
                coding agent can process requests and communicate with your
                selected language model.
              </p>
            </div>

            <div className="architecture">
              <div className="architecture-card">
                <span>01</span>
                <strong>React</strong>
                <small>Frontend</small>
              </div>

              <div className="architecture-arrow">→</div>

              <div className="architecture-card">
                <span>02</span>
                <strong>FastAPI</strong>
                <small>Backend</small>
              </div>

              <div className="architecture-arrow">→</div>

              <div className="architecture-card">
                <span>03</span>
                <strong>AI Agent</strong>
                <small>Reasoning</small>
              </div>

              <div className="architecture-arrow">→</div>

              <div className="architecture-card">
                <span>04</span>
                <strong>LLM</strong>
                <small>Generation</small>
              </div>
            </div>
          </div>
        </section>

        <section
          id="workspace"
          className="section workspace-section enhanced-workspace"
        >
          <div className="workspace-top">
            <div>
              <div className="eyebrow">AI WORKSPACE</div>

              <h2>What do you want to build?</h2>

              <p>
                Describe your coding task and the AI agent will help you
                design, debug and implement it.
              </p>
            </div>

            <div className="workspace-actions">
              <button
                className="workspace-clear"
                onClick={clearWorkspace}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="professional-workspace-card">
            <aside className="professional-sidebar">
              <div className="professional-sidebar-label">
                WORKSPACE
              </div>

              <button
                className={`professional-tab ${
                  activeTab === "generate" ? "active" : ""
                }`}
                onClick={() => setActiveTab("generate")}
              >
                <span className="professional-tab-icon">&lt;/&gt;</span>
                <span>Generate</span>
              </button>

              <button
                className={`professional-tab ${
                  activeTab === "analyze" ? "active" : ""
                }`}
                onClick={() => setActiveTab("analyze")}
              >
                <span className="professional-tab-icon">⌕</span>
                <span>Analyze</span>
              </button>

              <button
                className={`professional-tab ${
                  activeTab === "fix" ? "active" : ""
                }`}
                onClick={() => setActiveTab("fix")}
              >
                <span className="professional-tab-icon">✦</span>
                <span>Fix Code</span>
              </button>

              <div className="professional-divider" />

              <div className="professional-sidebar-label">
                QUICK START
              </div>

              {examples.map((example) => (
                <button
                  className="professional-example"
                  key={example}
                  onClick={() => chooseExample(example)}
                >
                  {example}
                </button>
              ))}
            </aside>

            <div className="professional-main">
              <div className="professional-toolbar">
                <div className="toolbar-left">
                  <div className="toolbar-title">
                    <span className="toolbar-live" />

                    {activeTab === "generate"
                      ? "Code Generation"
                      : activeTab === "analyze"
                        ? "Code Analysis"
                        : "Code Repair"}
                  </div>

                  <span className="toolbar-chip">
                    AI AGENT
                  </span>
                </div>

                <div className="toolbar-right">
                  <span className="toolbar-chip">
                    Python
                  </span>

                  <div className="toolbar-model">
                    <span>✦</span>
                    Gemini AI
                  </div>
                </div>
              </div>

              <div className="workspace-editor">
                <div className="editor-topline">
                  <span className="editor-label">
                    YOUR REQUEST
                  </span>

                  <span className="editor-hint">
                    Ctrl + Enter to run
                  </span>
                </div>

                <div className="ai-prompt-composer">
                  <textarea
                    className="professional-textarea"
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    onKeyDown={handlePromptKey}
                    placeholder={
                      activeTab === "generate"
                        ? "Describe what you want to build..."
                        : activeTab === "analyze"
                          ? "Paste your code and describe what you want analyzed..."
                          : "Paste your code or error and describe what needs fixing..."
                    }
                    rows={3}
                  />

                  <div className="ai-composer-bottom">
                    <div className="ai-composer-meta">
                      <span className="ai-composer-dot" />
                      <span>AI Agent</span>
                      <span className="ai-composer-divider">·</span>
                      <span>{prompt.length} characters</span>
                    </div>

                    <button
                      className="run-agent-button"
                      onClick={runAgent}
                      disabled={loading}
                      aria-label={loading ? "Processing request" : "Run AI agent"}
                    >
                      {loading ? "Working..." : "Run"}
                      <span>{loading ? "…" : "↑"}</span>
                    </button>
                  </div>
                </div>

                <div className="workspace-template-row">
                  <span className="workspace-template-label">Templates:</span>

                  {activeTab === "generate" && (
                    <>
                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Build a FastAPI REST API with JWT authentication"
                          )
                        }
                      >
                        FastAPI API
                      </button>

                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Build a machine learning prediction API using Python"
                          )
                        }
                      >
                        ML API
                      </button>

                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Build a RAG chatbot with FastAPI and a vector database"
                          )
                        }
                      >
                        RAG App
                      </button>
                    </>
                  )}

                  {activeTab === "analyze" && (
                    <>
                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Analyze this code for bugs, performance issues and code quality improvements."
                          )
                        }
                      >
                        Code Review
                      </button>

                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Analyze this Python code and explain how to improve its performance."
                          )
                        }
                      >
                        Performance
                      </button>
                    </>
                  )}

                  {activeTab === "fix" && (
                    <>
                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Fix this Python error and explain the root cause."
                          )
                        }
                      >
                        Python Error
                      </button>

                      <button
                        className="workspace-template"
                        onClick={() =>
                          setPrompt(
                            "Debug this API and provide the corrected implementation."
                          )
                        }
                      >
                        API Debug
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="response-panel">
                <div className="response-panel-header">
                  <div className="response-label">
                    <span className="response-live" />
                    AI RESPONSE
                  </div>

                  <button
                    className="response-copy"
                    onClick={() => {
                      if (response) {
                        navigator.clipboard?.writeText(response);
                      }
                    }}
                  >
                    Copy
                  </button>
                </div>

                <div className="professional-response-box">
                  {loading ? (
                    <div className="workspace-loading">
                      <div className="workspace-loading-orb">
                        AI
                      </div>

                      <div className="workspace-loading-copy">
                        <strong>
                          AI agent is thinking...
                        </strong>

                        <span>
                          Analyzing your request and preparing the solution
                        </span>
                      </div>
                    </div>
                  ) : response ? (
                    <FormattedResponse content={response} />
                  ) : (
                    <div className="workspace-empty">
                      <div className="workspace-empty-orb">
                        AI
                      </div>

                      <strong>
                        Your coding response will appear here.
                      </strong>

                      <span>
                        Describe what you want to build above, then press Run.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="search-section">
          <div className="search-heading">
            <div className="eyebrow">QUICK SEARCH</div>

            <h2>Find anything in your workspace.</h2>
          </div>

          <div className="search-wrapper">
            <span className="search-icon">⌕</span>

            <input
              id="global-search"
              value={search}
              onFocus={() => setSearchOpen(true)}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search features, tools, examples..."
            />

            {search && (
              <button
                className="search-clear"
                onClick={() => setSearch("")}
              >
                ×
              </button>
            )}

            <span className="search-shortcut">
              Ctrl K
            </span>
          </div>

          {searchOpen && (
            <div className="search-results">
              <div className="search-results-top">
                <span>
                  {search
                    ? `${filteredResults.length} results`
                    : "Quick access"}
                </span>

                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setSearch("");
                  }}
                >
                  Close
                </button>
              </div>

              {filteredResults.length === 0 ? (
                <div className="no-results">
                  <div>⌕</div>

                  <strong>
                    No matching features found.
                  </strong>

                  <span>
                    Try searching for generate, analyze, fix,
                    RAG, FastAPI or examples.
                  </span>
                </div>
              ) : (
                filteredResults.slice(0, 8).map((result, index) => (
                  <button
                    className="search-result"
                    key={`${result.title}-${index}`}
                    onClick={() => selectSearchResult(result)}
                  >
                    <span className="result-icon">
                      {result.type === "feature"
                        ? "✦"
                        : result.type === "example"
                          ? "⌘"
                          : "?"}
                    </span>

                    <span className="result-content">
                      <strong>{result.title}</strong>

                      <small>{result.text}</small>
                    </span>

                    <span className="result-arrow">
                      →
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </section>

        <section id="faq" className="section faq-section">
          <div className="faq-grid">
            <div className="faq-intro">
              <div className="eyebrow">
                DOCUMENTATION
              </div>

              <h2>
                Frequently asked
                <span> questions.</span>
              </h2>

              <p>
                Everything you need to understand the AI coding
                workspace and development workflow.
              </p>

              <button
                className="secondary-button"
                onClick={() => openWorkspace("generate")}
              >
                Open Workspace →
              </button>
            </div>

            <div className="faq-list">
              {faqs.map((faq, index) => (
                <div
                  className={`faq-item ${
                    openFaq === index ? "open" : ""
                  }`}
                  key={faq.question}
                >
                  <button
                    className="faq-question"
                    onClick={() =>
                      setOpenFaq(
                        openFaq === index ? null : index
                      )
                    }
                  >
                    <span>{faq.question}</span>

                    <span className="faq-plus">
                      {openFaq === index ? "−" : "+"}
                    </span>
                  </button>

                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <strong>AI Coding Agent</strong>

            <span>
              Intelligent development workspace
            </span>
          </div>

          <div className="footer-links">
            <button onClick={() => scrollToSection("home")}>
              Home
            </button>

            <button onClick={() => scrollToSection("features")}>
              Features
            </button>

            <button onClick={() => scrollToSection("workspace")}>
              Workspace
            </button>

            <button onClick={() => scrollToSection("faq")}>
              Docs
            </button>
          </div>

          <span className="copyright">
            © 2026 AI Coding Agent
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;