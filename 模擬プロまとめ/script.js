"use strict";

(() => {
  const search = document.getElementById("site-search");
  const count = document.getElementById("search-count");
  const empty = document.getElementById("no-results");
  const cards = Array.from(document.querySelectorAll(".search-item"));
  const sections = Array.from(document.querySelectorAll(".guide-section"));
  const links = Array.from(document.querySelectorAll("#toc a"));

  const keywords = new Set([
    "and", "as", "assert", "async", "await", "break", "class", "continue",
    "def", "del", "elif", "else", "except", "False", "finally", "for",
    "from", "global", "if", "import", "in", "is", "lambda", "None",
    "nonlocal", "not", "or", "pass", "raise", "return", "True", "try",
    "while", "with", "yield"
  ]);
  const libraries = new Set([
    "datetime", "Path", "Page", "playwright", "pytest", "expect"
  ]);
  const pythonTokenPattern = /#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|[\p{L}_][\p{L}\p{N}_]*|[^\S\n]+|\n|./gu;

  function highlightPython(code) {
    const source = code.textContent;
    const tokens = source.match(pythonTokenPattern) || [];
    const fragment = document.createDocumentFragment();
    let expectingDefinition = "";
    let importMode = "";

    tokens.forEach((token, index) => {
      let className = "";
      if (token === "\n") {
        importMode = "";
      } else if (token.startsWith("#")) {
        className = "tok-comment";
      } else if (token.startsWith("\"") || token.startsWith("'")) {
        className = "tok-string";
      } else if (/^\d/.test(token)) {
        className = "tok-number";
      } else if (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(token)) {
        if (expectingDefinition) {
          className = expectingDefinition === "class" ? "tok-class" : "tok-function";
          expectingDefinition = "";
        } else if (keywords.has(token)) {
          className = "tok-keyword";
          if (token === "class" || token === "def") expectingDefinition = token;
          if (token === "from") importMode = "module";
          if (token === "import") importMode = "symbols";
        } else if (importMode) {
          className = "tok-library";
        } else if (libraries.has(token)) {
          className = "tok-library";
        } else if (tokens.slice(index + 1).find((next) => next.trim()) === "(") {
          className = "tok-function";
        } else if (/^[A-Z]/.test(token)) {
          className = "tok-class";
        } else {
          className = "tok-variable";
        }
      }

      if (!className) {
        fragment.append(document.createTextNode(token));
      } else {
        const span = document.createElement("span");
        span.className = className;
        span.textContent = token;
        fragment.append(span);
      }
    });

    code.replaceChildren(fragment);
  }

  document.querySelectorAll(".language-python").forEach(highlightPython);

  async function copyTemplate(button) {
    const code = button.closest(".template-code-wrap").querySelector("pre code, pre");
    const status = button.nextElementSibling;
    if (!code) {
      status.textContent = "コピー対象のコードが見つかりません。";
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code.textContent);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = code.textContent;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        let copied;
        try {
          textarea.select();
          copied = document.execCommand("copy");
        } finally {
          textarea.remove();
        }
        if (!copied) throw new Error("この環境ではコピーできませんでした。");
      }
      status.textContent = "コピーしました";
    } catch (error) {
      status.textContent = `コピーに失敗しました: ${error.message}`;
    }
  }

  document.querySelectorAll(".copy-code").forEach((button) => {
    button.addEventListener("click", () => copyTemplate(button));
  });

  function filterContent() {
    const query = search.value.trim().toLocaleLowerCase();
    let visibleCards = 0;

    cards.forEach((card) => {
      const matched = !query || card.textContent.toLocaleLowerCase().includes(query);
      card.hidden = !matched;
      if (matched) visibleCards += 1;
    });

    sections.forEach((section) => {
      const hasVisibleCard = section.querySelector(".search-item:not([hidden])");
      section.hidden = Boolean(query) && !hasVisibleCard;
      const link = links.find((item) => item.hash === `#${section.id}`);
      if (link) link.classList.toggle("hidden", section.hidden);
    });

    count.textContent = query
      ? `${visibleCards} 件の項目が一致`
      : "全セクションを表示中";
    empty.hidden = !query || visibleCards > 0;
  }

  search.addEventListener("input", filterContent);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        link.classList.toggle("active", link.hash === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: "-15% 0px -70% 0px" });

  sections.forEach((section) => observer.observe(section));
  filterContent();
})();
