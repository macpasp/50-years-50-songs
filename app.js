const $ = (sel) => document.querySelector(sel);

const I18N = {
  sv: {
    htmlLang: "sv",
    searchPlaceholder: "Sök år, låt, artist…",
    hidePlaylist: "Dölj spellista",
    showPlaylist: "Visa spellista",
    openSong: "Öppna låten på Spotify",
    copyLink: "Kopiera länk",
    copied: "Kopierad!",
    world: "Världen",
    life: "I mitt liv",
    spotify: "Spotify",
    empty: "Tomt än så länge.",
    footer: "",
    fetchErrorTitle: "Kunde inte läsa datafilen.",
    fetchErrorHelp: "Öppna sidan via en lokal server (krävs för att läsa JSON):",
    fetchErrorOpen: "Öppna sedan:"
  },
  en: {
    htmlLang: "en",
    searchPlaceholder: "Search year, song, artist…",
    hidePlaylist: "Hide playlist",
    showPlaylist: "Show playlist",
    openSong: "Open song on Spotify",
    copyLink: "Copy link",
    copied: "Copied!",
    world: "World",
    life: "In my life",
    spotify: "Spotify",
    empty: "Nothing yet.",
    footer: "Tip: iPhone → Share → “Add to Home Screen”.",
    fetchErrorTitle: "Could not load the data file.",
    fetchErrorHelp: "Open the page via a local server (required to load JSON):",
    fetchErrorOpen: "Then open:"
  }
};

const state = {
  lang: "sv",
  all: [],
  filtered: []
};

function getYearFromHash(){
  const h = (location.hash || "").replace("#","").trim();
  const y = parseInt(h, 10);
  return Number.isFinite(y) ? y : null;
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function stripLeadingQuotes(s){
  return String(s || "").replace(/^[\"“”]+/,"").trimStart();
}

function setActiveChip(year){
  document.querySelectorAll("#chips a").forEach(a => {
    const y = parseInt(a.dataset.year, 10);
    a.classList.toggle("active", y === year);
  });
}

function renderChips(){
  const wrap = $("#chips");
  wrap.innerHTML = "";
  for(const item of state.filtered){
    const a = document.createElement("a");
    a.className = "chip";
    a.href = `#${item.year}`;
    a.dataset.year = item.year;
    a.innerHTML = `
      <span><strong>${item.year}</strong></span>
      <span class="meta">${escapeHtml((item.song||"").trim())} – ${escapeHtml((item.artist||"").trim())}</span>
    `;
    wrap.appendChild(a);
  }
}

function renderYearView(year){
  const t = I18N[state.lang];

  const item = state.all.find(x => x.year === year) || state.all[0];
  if(!item){ $("#yearView").innerHTML = "<p>No data.</p>"; return; }

  document.title = `${item.year} – ${item.song} – 50 år – 50 låtar`;
  setActiveChip(item.year);

  const active = document.querySelector(`#chips a[data-year="${item.year}"]`);
  active?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });

  const directUrl = (item.spotify_track_url && item.spotify_track_url.trim())
    ? item.spotify_track_url.trim()
    : "https://open.spotify.com/";

  const embed = (item.spotify_embed_src && item.spotify_embed_src.trim()) ? item.spotify_embed_src.trim() : null;
  const embedHtml = embed ? `
    <div class="card">
      <h2>${t.spotify}</h2>
      <iframe
        title="Spotify Track"
        style="border-radius:12px"
        src="${embed}"
        width="100%"
        height="152"
        frameBorder="0"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"></iframe>
    </div>
  ` : "";

  const worldEvents = Array.isArray(item.world_events) ? item.world_events : [];
  const worldHtml = worldEvents.length
    ? `<ul>${worldEvents.map(e => `<li>${escapeHtml(stripLeadingQuotes(e))}</li>`).join("")}</ul>`
    : `<p><em>${t.empty}</em></p>`;

  const life = stripLeadingQuotes((item.life_text || "").trim());
  const lifeHtml = life
    ? `<p>${escapeHtml(life).replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br/>")}</p>`
    : `<p><em>${t.empty}</em></p>`;

  $("#yearView").innerHTML = `
    <div class="year-head">
      <div>
        <h1 class="year-title">${item.year}</h1>
        <div class="songline">🎵 <strong>${escapeHtml(item.song || "")}</strong> — ${escapeHtml(item.artist || "")}</div>
      </div>
      <div class="btnrow">
        <a class="btn primary" href="${directUrl}" target="_blank" rel="noopener">${t.openSong}</a>
        <button class="btn" id="copyLink">${t.copyLink}</button>
      </div>
    </div>

    ${embedHtml}

    <div class="card">
      <h2>${t.world}</h2>
      ${worldHtml}
    </div>

    <div class="card">
      <h2>${t.life}</h2>
      ${lifeHtml}
    </div>
  `;

  $("#copyLink")?.addEventListener("click", async () => {
    try{
      await navigator.clipboard.writeText(location.href);
      const b = $("#copyLink");
      b.textContent = t.copied;
      setTimeout(() => b.textContent = t.copyLink, 1200);
    }catch(e){
      alert("Copy failed. Please copy the URL manually.");
    }
  });
}

function applyFilter(q){
  const s = (q || "").trim().toLowerCase();
  state.filtered = !s ? [...state.all] : state.all.filter(x =>
    String(x.year).includes(s) ||
    (x.song||"").toLowerCase().includes(s) ||
    (x.artist||"").toLowerCase().includes(s)
  );
  renderChips();
  const y = getYearFromHash();
  if(y && state.filtered.some(x=>x.year===y)) renderYearView(y);
  else if(state.filtered[0]) { location.hash = `#${state.filtered[0].year}`; renderYearView(state.filtered[0].year); }
}

function adjustStickyOffsets(){
  const header = $("#top");
  const searchbar = $("#searchbar");
  if(!header || !searchbar) return;
  const h = header.getBoundingClientRect().height;
  searchbar.style.top = `${Math.round(h + 10)}px`;
}

function setLang(lang){
  state.lang = lang;
  localStorage.setItem("lang", lang);
  $("#btnSv").classList.toggle("active", lang === "sv");
  $("#btnEn").classList.toggle("active", lang === "en");

  const t = I18N[lang];
  document.documentElement.lang = t.htmlLang;
  $("#search").placeholder = t.searchPlaceholder;
  $("#footerText").textContent = t.footer;

  // Update toggle playlist label based on current state
  const box = $("#playlistBox");
  const btn = $("#togglePlaylist");
  const hidden = box?.classList.contains("hidden");
  btn.textContent = hidden ? t.showPlaylist : t.hidePlaylist;

  // Re-render current view
  const y = getYearFromHash() || (state.all[0]?.year ?? null);
  if(y) renderYearView(y);
}

function showError(lang){
  const t = I18N[lang];
  const box = $("#errorBox");
  box.classList.remove("hidden");
  box.innerHTML = `
    <strong>${t.fetchErrorTitle}</strong><br/>
    ${t.fetchErrorHelp}<br/><br/>
    <code>python3 -m http.server 8000</code><br/>
    ${t.fetchErrorOpen} <code>http://localhost:8000</code>
  `;
}

async function loadData(lang){
  const file = lang === "en" ? "data_en.json" : "data_sv.json";
  const res = await fetch(file, { cache: "no-store" });
  if(!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

async function init(){
  // Initial language: querystring ?lang=en | localStorage | browser
  const urlLang = new URLSearchParams(location.search).get("lang");
  const stored = localStorage.getItem("lang");
  const browser = (navigator.language || "sv").toLowerCase().startsWith("en") ? "en" : "sv";
  const initial = (urlLang === "en" || urlLang === "sv") ? urlLang : (stored || browser);

  $("#btnSv").addEventListener("click", async () => {
    try{
      const d = await loadData("sv");
      state.all = d;
      state.filtered = [...state.all];
      renderChips();
      setLang("sv");
    }catch(e){
      console.error(e);
      showError("sv");
    }
  });

  $("#btnEn").addEventListener("click", async () => {
    try{
      const d = await loadData("en");
      state.all = d;
      state.filtered = [...state.all];
      renderChips();
      setLang("en");
    }catch(e){
      console.error(e);
      showError("en");
    }
  });

  try{
    const d = await loadData(initial);
    state.all = d;
    state.filtered = [...state.all];
    renderChips();

    setLang(initial);

    const y = getYearFromHash() || (state.all[0]?.year ?? null);
    if(y){ renderYearView(y); if(!location.hash) location.hash = `#${y}`; }

    window.addEventListener("hashchange", () => {
      const yy = getYearFromHash();
      if(yy) renderYearView(yy);
    });

    $("#search").addEventListener("input", (e)=>applyFilter(e.target.value));

    $("#togglePlaylist")?.addEventListener("click", () => {
      const box = $("#playlistBox");
      const btn = $("#togglePlaylist");
      const isHidden = box.classList.toggle("hidden");
      const t = I18N[state.lang];
      btn.textContent = isHidden ? t.showPlaylist : t.hidePlaylist;
      adjustStickyOffsets();
    });

    adjustStickyOffsets();
    window.addEventListener("resize", adjustStickyOffsets);
  }catch(e){
    console.error(e);
    showError(initial);
  }
}

init();
