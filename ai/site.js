// Shared nav, footer and helpers for the DevInventor sub-pages (pricing, voices, product, docs, contact, legal).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EMAIL = "2465devendra@gmail.com";
  window.DI = { $, $$, EMAIL, WHATSAPP: "919618428273" };

  const arrow = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const here = location.pathname.split("/").pop() || "index.html";
  const cur = (f) => (here === f ? ' class="cur"' : "");

  const nav = $("#site-nav");
  if (nav) nav.outerHTML = `
<div class="progress" id="progress"></div>
<header class="nav-wrap">
  <nav class="nav">
    <a href="index.html" class="logo" aria-label="DevInventor home">DEVINVENT<span>O</span>R</a>
    <ul class="nav-links" id="navLinks">
      <li class="has-menu">
        <button class="nav-btn">Product <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="menu">
          <a href="product.html?p=instant"><b>Instant leads</b><small>Call every enquiry in 30s</small></a>
          <a href="product.html?p=campaigns"><b>Bulk campaigns</b><small>Work through your lists</small></a>
          <a href="product.html?p=inbound"><b>Inbound</b><small>Answer your number 24/7</small></a>
        </div>
      </li>
      <li><a href="voices.html"${cur("voices.html")}>Voices</a></li>
      <li><a href="pricing.html"${cur("pricing.html")}>Pricing</a></li>
      <li><a href="contact.html"${cur("contact.html")}>Contact</a></li>
      <li><a href="docs.html"${cur("docs.html")}>Docs</a></li>
      <li><a href="docs.html#lead-intake">API</a></li>
    </ul>
    <div class="nav-right">
      <a href="../request.html" class="signin">Sign in</a>
      <a href="index.html#build" class="btn btn-brand">Start free ${arrow}</a>
      <button class="burger" id="burger" aria-label="Menu"><span></span><span></span></button>
    </div>
  </nav>
</header>`;

  const cta = $("#site-cta");
  if (cta) cta.outerHTML = `
<section class="cta-sec">
  <div class="container">
    <div class="cta reveal">
      <h2>Your first employee can<br>be calling leads today.</h2>
      <p>Start with ₹50 free credit. No card, no setup fee. From ₹4.5 per minute after that.</p>
      <div class="cta-btns">
        <a href="index.html#build" class="btn btn-white">Start free</a>
        <a href="contact.html" class="btn btn-ghost">Talk to us</a>
      </div>
    </div>
  </div>
</section>`;

  const foot = $("#site-foot");
  if (foot) foot.outerHTML = `
<footer class="footer">
  <div class="container">
    <div class="foot-grid">
      <div class="foot-brand">
        <a href="index.html" class="logo">DEVINVENT<span>O</span>R</a>
        <p>AI employees that make your business calls: every lead, every list, in seven Indian languages.</p>
        <a href="mailto:${EMAIL}" class="mail">${EMAIL}</a>
      </div>
      <div><h5>Product</h5><a href="product.html?p=instant">Instant leads</a><a href="product.html?p=campaigns">Bulk campaigns</a><a href="product.html?p=inbound">Inbound</a><a href="voices.html">Voices</a><a href="pricing.html">Pricing</a></div>
      <div><h5>Industries</h5><a href="voices.html#industries">BFSI</a><a href="voices.html#industries">Real estate</a><a href="voices.html#industries">Healthcare</a><a href="voices.html#industries">Education</a><a href="voices.html#industries">Automotive</a><a href="voices.html#industries">E-commerce</a></div>
      <div><h5>By language</h5><a href="voices.html?l=ta">Tamil AI voice agents</a><a href="voices.html?l=te">Telugu AI voice agents</a><a href="voices.html?l=kn">Kannada AI voice agents</a><a href="voices.html?l=ml">Malayalam AI voice agents</a><a href="voices.html?l=hi">Hindi AI voice agents</a><a href="voices.html?l=mr">Marathi AI voice agents</a></div>
      <div><h5>Resources</h5><a href="docs.html">Docs</a><a href="docs.html#lead-intake">Lead API</a><a href="docs.html#webhook">Webhooks</a><a href="pricing.html#faq">FAQ</a></div>
      <div><h5>Company</h5><a href="contact.html">Contact</a><a href="https://instagram.com/devinventor2010" target="_blank" rel="noopener">Instagram</a><a href="../index.html">Project services</a></div>
    </div>
    <div class="foot-bottom">
      <span>© ${new Date().getFullYear()} DevInventor</span><a href="legal.html#terms">Terms</a><a href="legal.html#privacy">Privacy</a><a href="legal.html#refunds">Refunds</a>
    </div>
  </div>
  <div class="wordmark">DEVINVENT<span>O</span>R</div>
</footer>
<div class="toast" id="toast"></div>`;

  // Helpers
  DI.toast = (msg) => {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(DI.toast.t); DI.toast.t = setTimeout(() => t.classList.remove("show"), 2800);
  };
  const prog = $("#progress");
  addEventListener("scroll", () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (prog) prog.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
  }, { passive: true });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.1 });
  DI.observe = () => $$(".reveal:not(.in)").forEach((el) => io.observe(el));
  DI.observe();

  const burger = $("#burger");
  if (burger) burger.onclick = () => $("#navLinks").classList.toggle("open");

  // Once the voice server is deployed, Sign in / Start free open its dashboard.
  if (window.DEVINVENTOR_API) {
    const dash = window.DEVINVENTOR_API.replace(/\/$/, "") + "/dashboard/";
    $$("a.signin, .nav-right a.btn-brand, .cta-btns a.btn-white").forEach((a) => (a.href = dash));
  }
})();
