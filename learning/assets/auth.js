(async () => {
  const user = await DI.layout("login");
  const next = DI.param("next");
  const safeNext = next && /^[a-z0-9_-]+\.html(\?[\w=&%.-]*)?$/i.test(next) ? next : "dashboard.html";
  if (user) { location.replace(safeNext); return; }
  const form = document.getElementById("authForm");
  const signup = form.dataset.mode === "signup";
  const msg = document.getElementById("msg");
  const link = document.getElementById("switchLink");
  if (next) link.href += "?next=" + encodeURIComponent(safeNext);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.innerHTML = "";
    const body = Object.fromEntries(new FormData(form));
    const btn = form.querySelector("button");
    btn.disabled = true;
    btn.textContent = signup ? "Creating account…" : "Logging in…";
    try {
      await DI.api(signup ? "/signup" : "/login", { method: "POST", body });
      location.href = safeNext;
    } catch (err) {
      msg.innerHTML = `<div class="msg error">${DI.esc(err.message)}</div>`;
      btn.disabled = false;
      btn.textContent = signup ? "Sign up" : "Log in";
    }
  });
})();
