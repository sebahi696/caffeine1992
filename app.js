/* Caffeine 1992 prototype — all data is mock and lives in this browser (localStorage). */
(function () {
  const C = window.CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => C.pricing.currency + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const usd = n => "$" + Number(n).toFixed(2).replace(/\.00$/, "");
  const DAY = 864e5;
  const KEY = "c92-demo-v1";

  /* ---------- phone helpers ---------- */
  const norm = p => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("961")) d = d.slice(3); if (d.startsWith("0")) d = d.slice(1); return d; };
  const fmt = d => d.length >= 7 ? `+961 ${d.slice(0, d.length - 6)} ${d.slice(-6, -3)} ${d.slice(-3)}` : "+961 " + d;
  const valid = d => d.length >= 7 && d.length <= 8;

  /* ---------- seed data ---------- */
  function seed() {
    const now = Date.now();
    const names = [["70111222", "", false], ["71234567", "Maya Haddad", true], ["03456789", "Karim Nassar", true], ["76555444", "", false], ["81222333", "Lynn Khoury", true],
      ["70999888", "", false], ["03111000", "Georges Aoun", true], ["71888777", "", false], ["76123123", "Nour Saab", true], ["70321321", "", false], ["78444555", "Hadi Mansour", false], ["03777666", "", false]];
    const customers = {};
    names.forEach(([p, n, g], i) => {
      const ph = norm(p); const visits = 3 + ((i * 7) % 19); const hist = []; let pts = 0, spent = 0;
      for (let v = 0; v < visits; v++) {
        const amt = [3.5, 4, 5, 5.5, 7, 12, 8.5][(i + v) % 7];
        const p2 = Math.round(amt * C.loyalty.pointsPerDollar);
        const daysAgo = i === 5 || i === 11 ? 25 + v * 3 : v * (2 + (i % 3));
        hist.push({ t: now - daysAgo * DAY - i * 3600e3, d: amt, pts: p2, note: "In store" }); pts += p2; spent += amt;
      }
      if (visits > 12) { hist.push({ t: now - 4 * DAY, d: 0, pts: -100, note: "Redeemed: Free espresso" }); pts -= 100; }
      hist.sort((a, b) => b.t - a.t);
      customers[ph] = { name: n, email: g ? n.toLowerCase().replace(" ", ".") + "@gmail.com" : "", google: g, points: pts, spent, visits, last: hist[0].t, created: hist[hist.length - 1].t, history: hist.slice(0, 30) };
    });
    const menu = [
      { cat: "Espresso bar", items: [["Espresso", "Single origin, rich crema", 2.5], ["Double espresso", "", 3.5], ["Americano", "", 3.5], ["Cappuccino", "Silky foam", 4.5], ["Flat white", "House favourite", 5], ["Spanish latte", "Condensed milk, sweet", 5.5]] },
      { cat: "Iced", items: [["Iced latte", "", 5], ["Cold brew", "18-hour steep", 5.5], ["Iced Spanish latte", "", 6], ["Affogato", "Espresso over vanilla ice cream", 6]] },
      { cat: "Lebanese corner", items: [["Ahweh (Lebanese coffee)", "Cardamom, served in a rakweh", 2.5], ["White coffee", "Orange blossom water", 2], ["Sahlab", "Winter special", 4]] },
      { cat: "Bakery", items: [["Butter croissant", "", 3], ["Zaatar croissant", "", 3.5], ["Banana bread", "", 3.5], ["Chocolate cookie", "", 2.5]] },
      { cat: "Beans", items: [["House blend 250g", "Chocolatey, nutty", 12], ["Ethiopia Yirgacheffe 250g", "Floral, citrus", 16], ["Lebanese coffee w/ cardamom 250g", "", 9]] }
    ].map(c => ({ cat: c.cat, items: c.items.map(([n, d, p]) => ({ n, d, p, out: false })) }));
    const staff = [{ n: "Rami", pin: "1111", start: "07:00" }, { n: "Lea", pin: "2222", start: "08:00" }, { n: "Karim", pin: "3333", start: "15:00" }];
    const t0 = new Date(); t0.setHours(7, 4, 0, 0);
    const att = [{ n: "Rami", type: "in", t: t0.getTime() }];
    return { customers, menu, staff, att, rewards: C.loyalty.rewards.map(r => ({ ...r })) };
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  save();

  const ago = t => { const d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d + " days ago"; };
  const toast = (el, msg) => { el.innerHTML = msg; el.classList.add("show"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("show"), 3200); };
  const nextReward = pts => S.rewards.slice().sort((a, b) => a.pts - b.pts).find(r => r.pts > pts);

  /* ---------- deck navigation ---------- */
  const slides = $$(".slide");
  let cur = 0;
  const list = $("#stepList");
  slides.forEach((s, i) => { const li = document.createElement("li"); li.textContent = s.dataset.title; li.onclick = () => { go(i); $("#drawer").classList.remove("open"); }; list.appendChild(li); });
  function go(i) {
    if (i === "last") i = slides.length - 1;
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides[cur].classList.remove("active"); cur = i; slides[cur].classList.add("active"); slides[cur].scrollTop = 0;
    $("#progressBar").style.width = (cur / (slides.length - 1)) * 100 + "%";
    $("#pageNum").textContent = cur === 0 ? "Welcome" : `${cur} / ${slides.length - 1} · ${slides[cur].dataset.title}`;
    $("#prevBtn").disabled = cur === 0;
    $("#nextBtn").textContent = cur === slides.length - 1 ? "Start over ↺" : cur === slides.length - 2 ? "Proposal →" : "Next →";
    $$("#stepList li").forEach((li, k) => li.classList.toggle("active", k === cur));
    history.replaceState(null, "", "#" + cur);
    onEnter(cur);
  }
  $("#prevBtn").onclick = () => go(cur - 1);
  $("#nextBtn").onclick = () => go(cur === slides.length - 1 ? 0 : cur + 1);
  document.addEventListener("click", e => {
    const n = e.target.closest("[data-next]"); if (n) go(cur + 1);
    const g = e.target.closest("[data-go]"); if (g) go(g.dataset.go === "last" ? "last" : +g.dataset.go);
  });
  document.addEventListener("keydown", e => {
    if (e.target.matches("input,select,textarea")) return;
    if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1);
  });
  $("#menuBtn").onclick = () => $("#drawer").classList.toggle("open");
  $("#resetDemo").onclick = () => { S = seed(); save(); renderAll(); $("#drawer").classList.remove("open"); };
  // swipe
  let sx = null, sy = null;
  $("#deck").addEventListener("touchstart", e => { if (e.target.closest(".device,.table-wrap,input,.dash")) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $("#deck").addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1)); sx = null; }, { passive: true });

  function onEnter(i) {
    const t = slides[i].dataset.title;
    if (t === "Customer rewards page") renderCustView();
    if (t === "Owner dashboard") renderDash();
    if (t === "Loyalty at the counter") lookupCashier();
  }

  /* ---------- intro ---------- */
  $$("[data-cfg]").forEach(el => { const v = el.dataset.cfg.split(".").reduce((o, k) => o && o[k], C); if (v) el.textContent = v; });
  $("#pillRow").innerHTML = C.partner.portfolio.map(p => `<span class="pill">✓ ${esc(p)}</span>`).join("");

  /* ---------- cashier ---------- */
  const cPhone = $("#cPhone"), cAmount = $("#cAmount");
  let lastPhone = "";
  function lookupCashier() {
    const d = norm(cPhone.value); const box = $("#cCustomer");
    if (!valid(d)) { box.className = "cust-box muted"; box.textContent = "Enter a number to look up the customer"; $("#cRewards").innerHTML = ""; return; }
    const c = S.customers[d];
    if (!c) { box.className = "cust-box"; box.innerHTML = `<b>New customer</b><br><span class="small muted">${fmt(d)} will be created automatically on first purchase.</span>`; $("#cRewards").innerHTML = ""; return; }
    box.className = "cust-box";
    box.innerHTML = `<span class="pts">${c.points}</span><b>${esc(c.name || "Customer")}</b> ${c.google ? '<span class="tiny">· G linked</span>' : ""}<br><span class="small muted">${fmt(d)} · ${c.visits} visit${c.visits===1?"":"s"} · last ${ago(c.last).toLowerCase()}</span>`;
    $("#cRewards").innerHTML = S.rewards.map((r, k) => `<div class="reward-row"><span>🎁 ${esc(r.name)} <span class="muted">· ${r.pts} pts</span></span><button data-redeem="${k}" ${c.points < r.pts ? "disabled" : ""}>Redeem</button></div>`).join("");
  }
  cPhone.addEventListener("input", lookupCashier);
  $$("[data-amt]").forEach(b => b.onclick = () => { cAmount.value = (parseFloat(cAmount.value) || 0) + parseFloat(b.dataset.amt); });
  $("#cAdd").onclick = () => {
    const d = norm(cPhone.value); const amt = parseFloat(cAmount.value);
    if (!valid(d)) return toast($("#cToast"), "Please enter a valid Lebanese number (7–8 digits).");
    if (!(amt > 0)) return toast($("#cToast"), "Enter the order total, or tap a quick item.");
    const pts = Math.round(amt * C.loyalty.pointsPerDollar);
    let c = S.customers[d]; const isNew = !c;
    if (!c) c = S.customers[d] = { name: "", email: "", google: false, points: 0, spent: 0, visits: 0, last: Date.now(), created: Date.now(), history: [] };
    c.points += pts; c.spent += amt; c.visits++; c.last = Date.now(); c.history.unshift({ t: Date.now(), d: amt, pts, note: "In store" });
    save(); lastPhone = d; cAmount.value = ""; lookupCashier();
    const nr = nextReward(c.points);
    toast($("#cToast"), `${isNew ? "🎉 New customer created. " : "✅ "}<b>+${pts} points</b> to ${fmt(d)}. Total: <b>${c.points}</b>${nr ? `<br><span class="small">${nr.pts - c.points} more for a ${esc(nr.name.toLowerCase())}</span>` : ""}<br><span class="small">💬 WhatsApp sent: "Thanks for visiting Caffeine 1992! You earned ${pts} points."</span>`);
  };
  $("#cashier").addEventListener("click", e => {
    const b = e.target.closest("[data-redeem]"); if (!b) return;
    const d = norm(cPhone.value), c = S.customers[d], r = S.rewards[+b.dataset.redeem];
    if (!c || c.points < r.pts) return;
    c.points -= r.pts; c.history.unshift({ t: Date.now(), d: 0, pts: -r.pts, note: "Redeemed: " + r.name }); save(); lookupCashier();
    toast($("#cToast"), `🎁 <b>${esc(r.name)}</b> redeemed. ${c.points} points left.`);
  });

  /* ---------- google + whatsapp merge ---------- */
  $("#gBtn").onclick = () => { $("#suStep1").hidden = true; $("#suStep2").hidden = false; $("#suPhone").value = lastPhone ? lastPhone : ""; $("#suPhone").focus(); };
  $("#suName").addEventListener("input", e => { const v = e.target.value.trim() || "Guest"; $("#gName").textContent = v; $("#gAvatar").textContent = v[0].toUpperCase(); $("#gEmail").textContent = v.toLowerCase().replace(/\s+/g, ".").replace(/[^a-z.]/g, "") + "@gmail.com"; });
  $("#suGo").onclick = () => {
    const d = norm($("#suPhone").value); if (!valid(d)) { $("#suPhone").focus(); return; }
    const name = $("#suName").value.trim() || "Guest";
    let c = S.customers[d]; const existed = !!c && c.points > 0;
    if (!c) c = S.customers[d] = { name: "", email: "", google: false, points: 0, spent: 0, visits: 0, last: Date.now(), created: Date.now(), history: [] };
    c.name = name; c.google = true; c.email = $("#gEmail").textContent;
    if (!existed) { c.points += 50; c.history.unshift({ t: Date.now(), d: 0, pts: 50, note: "Welcome bonus" }); }
    save(); lastPhone = d; $("#vPhone").value = d;
    $("#suStep2").hidden = true; $("#suStep3").hidden = false;
    $("#suMsg").textContent = existed ? `Welcome back, ${name.split(" ")[0]}!` : `Welcome, ${name.split(" ")[0]}!`;
    $("#suSub").innerHTML = existed ? `We found <b>${c.visits} visits</b> and <b>${c.points} points</b> already earned on ${fmt(d)}. They're now linked to your Google account.` : `Your account is ready, with a <b>50-point welcome bonus</b>. Every time the cashier uses ${fmt(d)}, points land here.`;
  };

  /* ---------- customer view ---------- */
  $("#vPhone").addEventListener("input", renderCustView);
  function renderCustView() {
    let d = norm($("#vPhone").value);
    if (!valid(d)) d = lastPhone || "70111222";
    if (!$("#vPhone").value) $("#vPhone").value = d;
    const c = S.customers[d], el = $("#custView");
    if (!c) { el.innerHTML = `<div class="app-head"><span class="logo sm">C<small>1992</small></span><b>Caffeine Rewards</b></div><p class="center muted">No points on ${fmt(d)} yet.<br>Add some at the counter (step 2).</p>`; return; }
    const nr = nextReward(c.points); const prev = S.rewards.filter(r => r.pts <= c.points).length;
    const base = nr ? (S.rewards.slice().sort((a, b) => a.pts - b.pts).filter(r => r.pts <= c.points).pop() || { pts: 0 }).pts : 0;
    const pct = nr ? Math.min(100, Math.round(((c.points) / nr.pts) * 100)) : 100;
    el.innerHTML = `<div class="app-head"><span class="logo sm">C<small>1992</small></span><b>Caffeine Rewards</b></div>
      <p class="small" style="margin:0 0 10px">Hi ${esc(c.name ? c.name.split(" ")[0] : "there")} 👋 ${c.google ? "" : '<span class="tiny muted">· not signed in, still earning</span>'}</p>
      <div class="loy-card"><span class="small">Your points</span><div class="big">${c.points}</div>
      <div class="bar"><span style="width:${pct}%"></span></div>
      <span class="small">${nr ? `${nr.pts - c.points} points to <b>${esc(nr.name)}</b>` : "You can redeem every reward 🎉"}</span>
      <div class="tiny" style="margin-top:10px;opacity:.75">${fmt(d)} · ${c.visits} visits</div></div>
      <h4 class="mt">Rewards</h4><div class="rw-list">${S.rewards.map(r => `<div class="rw ${c.points >= r.pts ? "ok" : ""}"><span>${c.points >= r.pts ? "✅" : "🔒"} ${esc(r.name)}</span><b>${r.pts}</b></div>`).join("")}</div>
      <h4 class="mt">History</h4><ul class="hist">${c.history.slice(0, 8).map(h => `<li><span>${esc(h.note)}${h.d ? ` · ${usd(h.d)}` : ""}<br><span class="tiny muted">${ago(h.t)}</span></span><span class="${h.pts > 0 ? "plus" : "minus"}">${h.pts > 0 ? "+" : ""}${h.pts}</span></li>`).join("")}</ul>
      <p class="tiny center muted">Show this number at the counter: <b>${fmt(d)}</b></p>`;
  }

  /* ---------- dashboard ---------- */
  $("#dSearch").addEventListener("input", renderDash);
  function renderDash() {
    const all = Object.entries(S.customers); const now = Date.now();
    const totPts = all.reduce((a, [, c]) => a + c.points, 0), totSpent = all.reduce((a, [, c]) => a + c.spent, 0), visits = all.reduce((a, [, c]) => a + c.visits, 0);
    const redeemed = all.reduce((a, [, c]) => a + c.history.filter(h => h.pts < 0).length, 0);
    const active = all.filter(([, c]) => now - c.last < 14 * DAY).length;
    $("#kpis").innerHTML = [[all.length, "Loyalty customers"], [active, "Active last 14 days"], [visits, "Total visits"], [usd(Math.round(totSpent)), "Spent by members"], [totPts.toLocaleString(), "Points outstanding"], [redeemed, "Rewards redeemed"]]
      .map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("");
    const q = $("#dSearch").value.toLowerCase().replace(/\s/g, "");
    const rows = all.filter(([p, c]) => !q || p.includes(norm(q) || "§") || (c.name || "").toLowerCase().replace(/\s/g, "").includes(q)).sort((a, b) => b[1].spent - a[1].spent);
    $("#dTable tbody").innerHTML = rows.map(([p, c], i) => `<tr><td><b>${esc(c.name || "—")}</b>${c.google ? '<span class="tag">Google</span>' : ""}${i < 3 && !q ? '<span class="tag vip">VIP</span>' : ""}<br><span class="tiny muted">${fmt(p)}</span></td><td>${c.visits}</td><td>${usd(Math.round(c.spent))}</td><td><b>${c.points}</b></td><td>${ago(c.last)}</td><td><button data-gift="${p}">+50 gift</button></td></tr>`).join("") || `<tr><td colspan="6" class="muted">No match</td></tr>`;
    // bars
    const days = [...Array(7)].map((_, k) => { const d0 = new Date(now - (6 - k) * DAY); d0.setHours(0, 0, 0, 0); return { lab: d0.toLocaleDateString("en", { weekday: "short" }), s: d0.getTime(), n: 0 }; });
    all.forEach(([, c]) => c.history.forEach(h => { if (h.pts > 0 && h.d > 0) { const b = days.find(x => h.t >= x.s && h.t < x.s + DAY); if (b) b.n++; } }));
    const mx = Math.max(1, ...days.map(x => x.n));
    $("#bars").innerHTML = days.map(x => `<div><span>${x.n}</span><i style="height:${Math.max(4, (x.n / mx) * 90)}px"></i>${x.lab}</div>`).join("");
    $("#rewardEdit").innerHTML = S.rewards.map((r, k) => `<div class="rw-edit"><input class="name" data-rn="${k}" value="${esc(r.name)}"><input type="number" data-rp="${k}" value="${r.pts}"><span class="tiny muted">pts</span></div>`).join("") + `<p class="tiny muted">Edit and it updates everywhere: counter, customer page.</p>`;
    const lost = all.filter(([, c]) => now - c.last > 21 * DAY);
    $("#winback").innerHTML = lost.length ? `<b>${lost.length} regulars</b> haven't visited in 3+ weeks. One click sends them a "we miss you, here's double points this week" WhatsApp.` : "Everyone's been in recently. 👌";
  }
  $("#dash").addEventListener("click", e => {
    const b = e.target.closest("[data-gift]"); if (!b) return;
    const c = S.customers[b.dataset.gift]; c.points += 50; c.history.unshift({ t: Date.now(), d: 0, pts: 50, note: "Gift from Caffeine 1992" }); save(); renderDash();
  });
  $("#dash").addEventListener("change", e => {
    const n = e.target.dataset.rn, p = e.target.dataset.rp;
    if (n != null) S.rewards[n].name = e.target.value || S.rewards[n].name;
    if (p != null && +e.target.value > 0) S.rewards[p].pts = Math.round(+e.target.value);
    save();
  });

  /* ---------- menu ---------- */
  let menuCat = 0;
  function renderMenu() {
    const edit = $("#menuEdit").checked; const cat = S.menu[menuCat];
    $("#menuView").innerHTML = `<div class="app-head"><span class="logo sm">C<small>1992</small></span><b>Menu</b></div>
      <div class="menu-tabs">${S.menu.map((c, i) => `<button data-cat="${i}" class="${i === menuCat ? "on" : ""}">${esc(c.cat)}</button>`).join("")}</div>
      ${cat.items.map((it, k) => `<div class="m-item ${it.out ? "out" : ""}"><div><h5>${esc(it.n)}</h5>${it.d ? `<p>${esc(it.d)}</p>` : ""}${edit ? `<button class="so" data-so="${k}">${it.out ? "Back in stock" : "Mark sold out"}</button>` : ""}</div>
      ${edit ? `<input type="number" step="0.5" data-price="${k}" value="${it.p}">` : `<span class="price">${usd(it.p)}</span>`}</div>`).join("")}
      <p class="tiny center muted mt">Scan the QR on your table to see this menu</p>`;
  }
  $("#menuEdit").onchange = renderMenu;
  $("#menuView").addEventListener("click", e => {
    const c = e.target.closest("[data-cat]"); if (c) { menuCat = +c.dataset.cat; renderMenu(); }
    const so = e.target.closest("[data-so]"); if (so) { const it = S.menu[menuCat].items[+so.dataset.so]; it.out = !it.out; save(); renderMenu(); }
  });
  $("#menuView").addEventListener("change", e => { const k = e.target.dataset.price; if (k != null && +e.target.value > 0) { S.menu[menuCat].items[k].p = +e.target.value; save(); } });

  /* ---------- attendance ---------- */
  let pin = "";
  $("#keypad").innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].map(k => `<button data-k="${k}" class="${k === "OK" ? "go" : ""}">${k}</button>`).join("");
  const showPin = () => $("#pinDisp").textContent = [0, 1, 2, 3].map(i => i < pin.length ? "●" : "•").join(" ");
  $("#keypad").addEventListener("click", e => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "⌫") pin = pin.slice(0, -1); else if (k === "OK") return punch(); else if (pin.length < 4) pin += k;
    showPin(); if (pin.length === 4) setTimeout(punch, 150);
  });
  function punch() {
    const s = S.staff.find(x => x.pin === pin); pin = ""; showPin();
    if (!s) return toast($("#attToast"), "❌ Unknown PIN. Try 1111, 2222 or 3333.");
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const mine = S.att.filter(a => a.n === s.n && a.t >= today.getTime());
    const type = mine.length && mine[mine.length - 1].type === "in" ? "out" : "in";
    const now = Date.now(); S.att.push({ n: s.n, type, t: now }); save(); renderAtt();
    const [h, m] = s.start.split(":").map(Number); const st = new Date(); st.setHours(h, m, 0, 0);
    const late = type === "in" && now - st.getTime() > 10 * 60e3 && now - st.getTime() < 8 * 3600e3;
    let extra = "";
    if (type === "out") { const lastIn = mine.filter(a => a.type === "in").pop(); if (lastIn) { const mins = Math.round((now - lastIn.t) / 60e3); extra = ` · ${Math.floor(mins / 60)}h ${mins % 60}m worked`; } }
    toast($("#attToast"), `${type === "in" ? "👋 Good to see you" : "👋 See you tomorrow"}, <b>${s.n}</b>. Clocked <b>${type}</b> at ${new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}${extra}${late ? ' <span class="late">· late</span>' : ""}`);
  }
  function renderAtt() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const t = S.att.filter(a => a.t >= today.getTime());
    const on = S.staff.filter(s => { const m = t.filter(a => a.n === s.n); return m.length && m[m.length - 1].type === "in"; });
    $("#onShift").innerHTML = on.length ? on.map(s => `<span>● ${esc(s.n)}</span>`).join("") : '<span style="background:#f6efe4;color:var(--muted)">Nobody clocked in</span>';
    $("#attLog").innerHTML = t.slice().reverse().map(a => `<div><span>${esc(a.n)} · clock ${a.type}</span><span>${new Date(a.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>`).join("") || '<div class="muted">No entries yet</div>';
  }
  const tick = () => $("#clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  tick(); setInterval(tick, 30e3);

  /* ---------- shop ---------- */
  const products = [["House Blend", "250g · chocolate, hazelnut", 14, "#4a2c1d"], ["Lebanese Coffee + Cardamom", "500g · the taste of home", 16, "#7a4a2e"], ["Ethiopia Yirgacheffe", "250g · floral, citrus", 19, "#8c5a3a"], ["Gift Box: 3 roasts", "3 × 250g + card", 45, "#2a1a12"]];
  const ship = [["United Arab Emirates", 18], ["Saudi Arabia", 20], ["France", 25], ["Germany", 25], ["United Kingdom", 26], ["Canada", 32], ["United States", 32], ["Australia", 38]];
  const cart = {};
  let country = 0;
  function renderShop() {
    const items = Object.entries(cart).filter(([, q]) => q > 0);
    const sub = items.reduce((a, [i, q]) => a + products[i][2] * q, 0), sh = items.length ? ship[country][1] : 0;
    $("#shop").innerHTML = `<div class="app-head"><span class="logo sm">C<small>1992</small></span><b>Shop · Worldwide</b></div>
      <p class="tiny center muted" style="margin-top:-8px">Roasted in Lebanon, shipped to your door</p>
      ${products.map((p, i) => `<div class="prod"><div class="bag" style="background:${p[3]}">C1992<br>${p[0].split(" ")[0]}</div><div><h5>${esc(p[0])}</h5><p>${esc(p[1])}</p><b>${usd(p[2])}</b></div>
        <div class="qty"><button data-q="${i}" data-d="-1">−</button><span>${cart[i] || 0}</span><button data-q="${i}" data-d="1">+</button></div></div>`).join("")}
      <label>Ship to</label><select id="country">${ship.map((s, i) => `<option value="${i}" ${i === country ? "selected" : ""}>${s[0]}</option>`).join("")}</select>
      <div class="cart"><div><span>Subtotal</span><span>${usd(sub)}</span></div><div><span>Shipping (5–9 days)</span><span>${items.length ? usd(sh) : "—"}</span></div>
      <div class="tot"><span>Total</span><span>${usd(sub + sh)}</span></div>
      ${items.length ? `<div class="tiny muted">+${Math.round(sub * C.loyalty.pointsPerDollar)} loyalty points</div>` : ""}</div>
      <button class="btn primary block" id="payBtn" ${items.length ? "" : "disabled"}>Pay with card</button>
      <p class="tiny center muted" id="payMsg"></p>`;
  }
  $("#shop").addEventListener("click", e => {
    const b = e.target.closest("[data-q]"); if (b) { const i = b.dataset.q; cart[i] = Math.max(0, (cart[i] || 0) + +b.dataset.d); renderShop(); }
    if (e.target.id === "payBtn") { for (const k in cart) cart[k] = 0; renderShop(); $("#payMsg").textContent = "✅ Demo order placed. In the real shop this goes to a secure card checkout and you get an order alert on WhatsApp."; }
  });
  $("#shop").addEventListener("change", e => { if (e.target.id === "country") { country = +e.target.value; renderShop(); } });

  /* ---------- timeline ---------- */
  const T = C.timeline;
  $("#timeline").innerHTML = [
    ["Week 1", "Kick-off", "Logo, colours, photos, menu and rewards rules agreed. Domain and business emails set up."],
    [`Week ${T.loyaltyLiveWeeks}`, "Loyalty live at the counter", "Cashier screen on your tablet, customers earn points by phone number from day one."],
    [`Week ${T.websiteLiveWeeks}`, "Website, menu and rewards page live", "Google sign-in + WhatsApp linking, QR menu on tables, owner dashboard, Google Business Profile optimized."],
    [`Week ${T.attendanceWeeks}`, "Staff attendance live", "PIN clock-in on the shop tablet, monthly hours report."],
    [`Week ${T.shippingStoreWeeks}`, "International coffee shop live", "Products, card payments, shipping rates by country. (Partner plan)"],
    ["Every month after", "Grow", "Menu updates, SEO/GEO work, campaigns to bring regulars back, new features, and a monthly report. (Partner plan)"]
  ].map(([w, b, p]) => `<div class="tl"><span class="when">${w}</span><br><b>${b}</b><p>${p}</p></div>`).join("");

  /* ---------- proposal ---------- */
  function renderProposal() {
    const P = C.pricing, cur = P.currency;
    const yr = P.retainerMonthly * P.retainerMinMonths + P.retainerSetup;
    $("#options").innerHTML = `
    <div class="opt best">
      <span class="badge">Recommended · best value</span>
      <p class="eyebrow" style="color:var(--crema)">Option A</p>
      <h3>Digital partner</h3>
      <p class="muted">I build everything, run it, and keep improving it with you every month.</p>
      <div class="price">${money(P.retainerMonthly)}<small> / month</small></div>
      <p class="small muted">Setup: <b style="color:var(--crema)">${P.retainerSetup ? money(P.retainerSetup) : "FREE"}</b> <span class="strike">${money(P.retainerSetupWaivedValue)}</span> · ${P.retainerMinMonths}-month minimum</p>
      <ul>
        <li>Website + live QR menu</li>
        <li>Phone-number loyalty + Google/WhatsApp linking</li>
        <li>Owner dashboard + customer rewards page</li>
        <li>Staff attendance system</li>
        <li>International coffee shipping shop</li>
        <li>Hosting, database, backups, security</li>
        <li>Domain + business email accounts</li>
        <li>Menu, price and content updates (just WhatsApp me)</li>
        <li>SEO + GEO + Google Business Profile management</li>
        <li>New features and improvements every month</li>
        <li>Monthly report: customers, visits, rewards, sales</li>
        <li>Priority support, same-day response</li>
      </ul>
      <button class="btn pick" data-choose="A">Choose Option A</button>
    </div>
    <div class="opt">
      <p class="eyebrow">Option B</p>
      <h3>One-time build</h3>
      <p class="muted">I build the website and the loyalty system, hand it over, and you take it from there.</p>
      <div class="price">${money(P.oneTimePrice)}<small> one time</small></div>
      <p class="small muted">${P.oneTimeSupportDays} days of bug fixes after launch</p>
      <ul>
        <li>Website + menu page</li>
        <li>Phone-number loyalty + Google/WhatsApp linking</li>
        <li>Owner dashboard + customer rewards page</li>
        <li>Handover of code, accounts and a short guide</li>
        <li class="no">Hosting, database, domain, emails (you arrange and pay)</li>
        <li class="no">Menu and content updates</li>
        <li class="no">Staff attendance</li>
        <li class="no">International shipping shop</li>
        <li class="no">SEO / GEO / Google Business management</li>
        <li class="no">New features, reports, ongoing support</li>
      </ul>
      <p class="small muted">You'll need someone to manage hosting, the database, emails, menu changes and fixes. Typically ${cur}${P.oneTimeOwnerMonthlyEstimate}/month, plus extra work from me at ${money(P.addonHourly)}/hour if needed.</p>
      <button class="btn ghost pick" data-choose="B">Choose Option B</button>
    </div>`;
    const rows = [
      ["", "Option A · Partner", "Option B · One-time"],
      ["Upfront cost", P.retainerSetup ? money(P.retainerSetup) : "$0", money(P.oneTimePrice)],
      ["Monthly", money(P.retainerMonthly), `$0 to me, ~${cur}${P.oneTimeOwnerMonthlyEstimate} to others`],
      ["Website + menu", "✓", "✓"], ["Phone loyalty + Google/WhatsApp", "✓", "✓"], ["Owner dashboard", "✓", "✓"],
      ["Hosting, database, domain, emails", "Included", "Not included"],
      ["Staff attendance", "✓", "—"], ["International shipping shop", "✓", "—"], ["SEO / GEO / Google Business", "Ongoing", "—"],
      ["Menu updates & new features", "Unlimited reasonable requests", "Paid per hour"],
      ["Monthly report", "✓", "—"], ["Support", "Same-day, ongoing", `${P.oneTimeSupportDays} days bug fixes`],
      ["Who runs it", "Me, with you", "You (or someone you hire)"]
    ];
    $("#compare").innerHTML = `<thead><tr>${rows[0].map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, i) => i === 0 ? `<td><b>${c}</b></td>` : `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>`;
    const T = C.timeline;
    const terms = [
      ["Scope", `<p><b>Option A</b> covers everything listed in its card. <b>Option B</b> covers the website (up to 5 pages), the menu, the phone-number loyalty system with Google + WhatsApp linking, the owner dashboard and the customer rewards page. Anything not listed is quoted separately before any work starts.</p>`],
      ["Timeline", `<ul><li>Loyalty live in ~${T.loyaltyLiveWeeks} weeks, full website in ~${T.websiteLiveWeeks} weeks from receiving content (logo, photos, menu, prices).</li><li>Option A only: attendance by week ${T.attendanceWeeks}, shipping shop by week ${T.shippingStoreWeeks}.</li><li>Delays in receiving content move the dates by the same amount.</li></ul>`],
      ["Payment schedule", `<ul><li><b>Option A:</b> ${money(P.retainerMonthly)} paid monthly in advance, starting on the kick-off date. No setup fee.</li><li><b>Option B:</b> 50% (${money(P.oneTimePrice / 2)}) to start, 50% (${money(P.oneTimePrice / 2)}) at launch, before handover.</li><li>Payment in USD, cash or bank transfer / Whish / OMT.</li></ul>`],
      ["Minimum term & cancellation (Option A)", `<ul><li>${P.retainerMinMonths}-month minimum, because the ${money(P.retainerSetupWaivedValue)} build is included at no setup cost.</li><li>After that, month to month. Cancel any time with 30 days' notice.</li><li>Cancelling before the minimum: either pay the remaining months, or pay the balance of the build value (${money(P.retainerSetupWaivedValue)} minus 1/${P.retainerMinMonths} for each month already paid) and take over the system.</li></ul>`],
      ["Ownership", `<ul><li>You always own your <b>customer data, domain, brand, content and Google Business Profile</b>, under either option.</li><li><b>Option B:</b> full code and accounts handed over on final payment.</li><li><b>Option A:</b> the system is licensed to you while the retainer is active. After the minimum term, if you leave, you get a full export of your data, and the code can be bought out for ${money(Math.round(P.retainerSetupWaivedValue / 2))}.</li></ul>`],
      ["Support & response times", `<ul><li><b>Option A:</b> urgent issues (site or loyalty down) handled within 4 hours, 9am–9pm, 7 days. Normal requests and menu updates within 1 business day.</li><li><b>Option B:</b> bug fixes for ${P.oneTimeSupportDays} days after launch. After that, ${money(P.addonHourly)}/hour, on request.</li></ul>`],
      ["Not included (third-party costs)", `<ul><li>WhatsApp Business API and SMS message fees (pay per message, usually a few cents each). Loyalty works fully without them.</li><li>Card payment gateway fees, courier and shipping costs, customs.</li><li>Paid ads budget (Google/Meta), professional photo or video shoots, printing (QR stands, cards).</li><li>Tablet or hardware for the counter.</li><li>Option B only: hosting, database, domain and email costs.</li></ul>`],
      ["Fair use (Option A)", `<p>Unlimited reasonable small requests (menu changes, text, photos, small tweaks). Large new projects (for example a mobile app or a second brand) are quoted separately, with a partner discount.</p>`]
    ];
    $("#terms").innerHTML = `<h3 style="grid-column:1/-1;margin-bottom:0">Terms</h3>` + terms.map(([s, b], i) => `<details ${i < 2 ? "open" : ""}><summary>${s}</summary>${b}</details>`).join("") +
      `<p class="tiny muted" style="grid-column:1/-1">Prices in USD. Proposal valid for ${C.proposalValidDays} days. Prototype data is fictional.</p>`;
    const wa = C.partner.whatsapp;
    const msg = c => encodeURIComponent(`Hi ${C.partner.name}, I went through the Caffeine 1992 proposal. I'd like to go with Option ${c}.`);
    $("#finalCta").innerHTML = `<h3>Ready when you are</h3><p>Pick an option and we start this week. Loyalty can be running at your counter in about ${T.loyaltyLiveWeeks} weeks.</p>
      <div class="cta-row">${wa ? `<a class="btn primary big" href="https://wa.me/${wa}?text=${msg("A")}" target="_blank" rel="noopener">Go with Option A on WhatsApp</a><a class="btn ghost" href="https://wa.me/${wa}?text=${msg("B")}" target="_blank" rel="noopener">Go with Option B</a>` : `<span class="btn primary big">Reply to ${esc(C.partner.name)} with "A" or "B"</span>`}</div>
      ${C.partner.email ? `<p class="small">${esc(C.partner.email)}</p>` : ""}`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-choose]"); if (!b) return;
    const wa = C.partner.whatsapp;
    if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${C.partner.name}, I went through the Caffeine 1992 proposal. I'd like to go with Option ${b.dataset.choose}.`)}`, "_blank", "noopener");
    else $("#finalCta").scrollIntoView({ behavior: "smooth" });
  });

  function renderAll() { lookupCashier(); renderCustView(); renderDash(); renderMenu(); renderAtt(); renderShop(); renderProposal(); }
  renderAll();
  const start = parseInt(location.hash.slice(1)); go(isNaN(start) ? 0 : start);
})();
