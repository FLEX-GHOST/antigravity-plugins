window.ZENITH_DOCS = (() => {
  const { ico, DOC_SECTIONS } = window.ZENITH_DATA;

  let cleanupObserver = null;

  const renderDocsView = (root, { onToast }) => {
    if (cleanupObserver) { cleanupObserver(); cleanupObserver = null; }

    root.innerHTML = `
      <header class="zn-view-head">
        <div>
          <h1>API Documentation</h1>
          <p>Three-column developer reference with scrollend-locked ToC and tabbed copyable snippets.</p>
        </div>
      </header>
      <div class="zn-docs-grid">
        <nav class="zn-docs-nav" aria-label="Documentation topics">
          <span class="zn-docs-label">CORE REFERENCE</span>
          ${DOC_SECTIONS.map((s) => `<a href="#${s.id}" data-doc-jump="${s.id}">${s.title}</a>`).join("")}
        </nav>

        <article class="zn-docs-article">
          ${DOC_SECTIONS.map((sec) => {
            const langs = Object.keys(sec.snippets);
            return `<section class="zn-doc-sec" id="${sec.id}">
              <h2>${sec.title}</h2>
              <p>${sec.body}</p>
              <div class="zn-callout">
                <span class="zn-ico">${ico("shield")}</span>
                <span>${sec.callout}</span>
              </div>
              <div class="zn-code-card" data-code-card="${sec.id}">
                <div class="zn-code-bar">
                  <div class="zn-code-tabs" role="tablist" aria-label="${sec.title} code language">
                    ${langs.map((lg, i) => `<button type="button" role="tab" data-lang="${lg}" aria-selected="${i === 0}">${lg}</button>`).join("")}
                  </div>
                  <button type="button" class="zn-btn" style="height:28px;padding:0 10px;" data-copy-btn>
                    <span class="zn-ico">${ico("copy")}</span><span>Copy</span>
                  </button>
                </div>
                <pre class="zn-code-pre"><code data-code-out></code></pre>
              </div>
            </section>`;
          }).join("")}
        </article>

        <aside class="zn-docs-toc" aria-label="On this page">
          <span class="zn-docs-label">ON THIS PAGE</span>
          ${DOC_SECTIONS.map((s, i) => `<a href="#${s.id}" data-toc-id="${s.id}" ${i === 0 ? 'aria-current="location"' : ""}>${s.title}</a>`).join("")}
        </aside>
      </div>`;

    DOC_SECTIONS.forEach((sec) => {
      const card = root.querySelector(`[data-code-card="${sec.id}"]`);
      const out = card.querySelector("[data-code-out]");
      const copyBtn = card.querySelector("[data-copy-btn]");
      let activeLang = Object.keys(sec.snippets)[0];
      out.textContent = sec.snippets[activeLang];

      card.querySelectorAll("[data-lang]").forEach((tab) => {
        tab.addEventListener("click", () => {
          activeLang = tab.dataset.lang;
          card.querySelectorAll("[data-lang]").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.lang === activeLang)));
          out.textContent = sec.snippets[activeLang];
        });
      });

      copyBtn.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(sec.snippets[activeLang]); } catch {}
        copyBtn.innerHTML = `<span class="zn-ico">${ico("check")}</span><span>Copied</span>`;
        onToast(`Copied ${activeLang} snippet`);
        setTimeout(() => { copyBtn.innerHTML = `<span class="zn-ico">${ico("copy")}</span><span>Copy</span>`; }, 1800);
      });
    });

    const tocLinks = Array.from(root.querySelectorAll("[data-toc-id]"));
    const secEls = DOC_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    const visibleSet = new Set();
    let scrollLock = false;
    let lockAbort = null;

    const setActiveToc = (id) => {
      tocLinks.forEach((a) => {
        if (a.dataset.tocId === id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    };

    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) visibleSet.add(en.target.id);
        else visibleSet.delete(en.target.id);
      });
      if (scrollLock) return;
      const hit = secEls.find((s) => visibleSet.has(s.id));
      if (hit) setActiveToc(hit.id);
    }, { threshold: 0, rootMargin: "-76px 0px -48% 0px" });

    secEls.forEach((s) => io.observe(s));

    root.querySelectorAll("[data-toc-id], [data-doc-jump]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const id = a.dataset.tocId || a.dataset.docJump;
        const target = document.getElementById(id);
        if (!target) return;
        if (lockAbort) lockAbort.abort();
        lockAbort = new AbortController();
        scrollLock = true;
        setActiveToc(id);
        const unlock = () => { scrollLock = false; if (lockAbort) lockAbort.abort(); };
        const fallback = setTimeout(unlock, 1100);
        window.addEventListener("scrollend", () => { clearTimeout(fallback); unlock(); }, { once: true, signal: lockAbort.signal });
        window.addEventListener("wheel", () => { clearTimeout(fallback); unlock(); }, { once: true, passive: true, signal: lockAbort.signal });
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    cleanupObserver = () => {
      io.disconnect();
      if (lockAbort) lockAbort.abort();
    };
  };

  return { renderDocsView };
})();
