// Dukaan Munshi: voice-first udhaar ledger. Plain JavaScript, no keys, no backend.
const KEY = "munshi.v1";
const $ = (id) => document.getElementById(id);
const rupee = (n) => "₹" + Number(n).toLocaleString("en-IN");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let state = { customers: [], transactions: [], shopping: [], lang: "hi-IN", shop: "Dukaan Munshi" };
let fails = 0, busy = false, lastReply = "", abortListen = () => {};

/* ---------- storage ---------- */
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) state = { ...state, ...s }; } catch (e) { /* first run */ }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked */ }
}
function loadDemo() {
  const now = Date.now(), day = 864e5;
  const demo = [["Sharma ji", 350, "9876500001"], ["Verma ji", 1200, ""], ["Gupta ji", 0, ""], ["Singh ji", 500, ""], ["Khan sahab", 150, ""]];
  state.customers = demo.map(([name, balance, phone]) => ({ name, balance, phone }));
  state.transactions = demo.filter((d) => d[1] > 0).map(([name, amount], i) => ({ customer: name, type: "credit", amount, time: now - (i + 1) * day }));
  state.shopping = [];
  save(); render();
}

/* ---------- replies in each language ---------- */
const T = {
  "hi-IN": {
    listening: "सुन रहा हूँ…", unclear: "आवाज़ साफ़ नहीं आई, दोबारा बोलिए।", nomatch: "समझ नहीं आया।",
    askCredit: (n, a, isNew) => (isNew ? `नया ग्राहक ${n}। ${a} रुपये उधार। जोड़कर लिख लूँ?` : `${n}, ${a} रुपये उधार। लिख लूँ?`),
    askPay: (n, a) => `${n} ने ${a} रुपये दिए। लिख लूँ?`,
    big: "इतनी बड़ी रकम है, पक्का?", cancelled: "ठीक है, कुछ नहीं लिखा।",
    saved: (n, b) => `हो गया। ${n} का कुल बाकी ${b} रुपये।`, bal: (n, b) => `${n} का ${b} रुपये बाकी है।`,
    which: (n) => `कौन से ${n}?`, noCust: (n) => `${n} नाम का ग्राहक नहीं मिला।`,
    summary: (c, p, top) => `आज ${c} रुपये उधार दिया, ${p} रुपये वापस आए।` + (top ? ` सबसे ज़्यादा बाकी ${top.name} का, ${top.balance} रुपये।` : ""),
    shop: (i) => `${i} सूची में जोड़ दी।`, askUndo: (t) => `आखिरी एंट्री हटा दूँ? ${t.customer}, ${t.amount} रुपये।`,
    noEntry: "हटाने के लिए कोई एंट्री नहीं है।", askPhone: (n) => `${n} का मोबाइल नंबर बोलिए।`,
    remind: (n, b) => `नमस्ते ${n}, आपका ${b} रुपये बाकी है। कृपया जल्दी चुका दें।`,
    micOff: "माइक काम नहीं कर रहा। नीचे टैप करके एंट्री कीजिए।", fb: "टैप करके एंट्री कीजिए", done: "हो गया।",
  },
  "en-IN": {
    listening: "Listening…", unclear: "I could not hear that clearly. Please say it again.", nomatch: "Sorry, I did not understand.",
    askCredit: (n, a, isNew) => (isNew ? `New customer ${n}. ${a} rupees credit. Add and save?` : `${n}, ${a} rupees credit. Save?`),
    askPay: (n, a) => `${n} paid ${a} rupees. Save?`,
    big: "That is a large amount. Are you sure?", cancelled: "Okay, nothing was saved.",
    saved: (n, b) => `Done. ${n} now owes ${b} rupees.`, bal: (n, b) => `${n} owes ${b} rupees.`,
    which: (n) => `Which ${n}?`, noCust: (n) => `No customer named ${n}.`,
    summary: (c, p, top) => `Today you gave ${c} rupees credit and received ${p} rupees.` + (top ? ` Highest due: ${top.name}, ${top.balance} rupees.` : ""),
    shop: (i) => `${i} added to the list.`, askUndo: (t) => `Remove the last entry? ${t.customer}, ${t.amount} rupees.`,
    noEntry: "There is no entry to remove.", askPhone: (n) => `Say the mobile number for ${n}.`,
    remind: (n, b) => `Hello ${n}, you have ${b} rupees pending. Please pay soon.`,
    micOff: "The microphone is not working. Please use the tap entry below.", fb: "Enter by tapping", done: "Done.",
  },
};
const L = () => T[state.lang];

/* ---------- screen text in each language ---------- */
const UI = {
  "hi-IN": {
    app: "दुकान मुंशी", tagline: "बोलकर हिसाब रखिए", due: "कुल बाकी", chipC: "आज उधार", chipP: "आज मिला", tap: "टैप करके बोलिए",
    who: "मुंशी जी", intro: "माइक दबाइए और बोलिए: “शर्मा जी को 200 का उधार”", replay: "दोबारा सुनें", try: "आज़माइए:",
    c1: "उधार", c2: "पैसे मिले", c3: "हिसाब", c4: "सूची",
    cmd1: "शर्मा जी को 200 का उधार", cmd2: "वर्मा जी ने 500 दिए", cmd3: "आज का हिसाब", cmd4: "चीनी खत्म हो रही है",
    yes: "हाँ", no: "नहीं", phName: "ग्राहक का नाम", phAmt: "रकम (₹)", fbCredit: "उधार दिया", fbPay: "पैसे मिले",
    hLedger: "ग्राहक और बाकी", hSummary: "आज का हिसाब", hList: "खरीदने की सूची", hSettings: "सेटिंग",
    lLang: "भाषा", lShop: "दुकान का नाम", lTest: "टेस्ट: कमांड टाइप कीजिए", phCmd: "शर्मा जी को 200 का उधार",
    bRun: "कमांड चलाएँ", bDemo: "डेमो मोड: 5 नमूना ग्राहक", bReset: "सब कुछ मिटा दें",
    nHome: "घर", nLedger: "खाता", nSummary: "हिसाब", nList: "सूची", nSettings: "सेटिंग",
    aMic: "माइक दबाइए और बोलिए", aTheme: "लाइट या डार्क मोड बदलें",
    noCustomers: "अभी कोई ग्राहक नहीं। माइक दबाकर पहली एंट्री बोलिए।", emptyList: "सूची खाली है। बोलिए: “चीनी खत्म हो रही है”।",
    stCredit: "उधार दिया", stPaid: "पैसे वापस आए", stCount: "आज की एंट्रियाँ", stTop: "सबसे ज़्यादा बाकी",
    dueWord: "बाकी", txCredit: "उधार", txPaid: "मिला", noTx: "अभी कोई एंट्री नहीं।", resetAsk: "सारा हिसाब मिटा दें?",
    wakeOff: "“मुंशी जी” बोलकर माइक चालू करें", wakeOn: "सुन रहा हूँ: बोलिए “मुंशी जी”",
    micOn: "माइक चालू है। अब बोलिए…", voice: "आवाज़ सुनाई दे रही है…",
    hint: {
      blocked: "माइक बंद है। Chrome के एड्रेस बार में लॉक आइकन > माइक्रोफ़ोन > अनुमति दें चुनिए, फिर पेज रीफ़्रेश कीजिए।",
      quiet: "कुछ सुनाई नहीं दिया। माइक के पास बोलिए।",
      capture: "कोई चालू माइक्रोफ़ोन नहीं मिला। सही माइक्रोफ़ोन चुनिए और उसे इस्तेमाल करने वाले दूसरे ऐप बंद कीजिए।",
      network: "Chrome की आवाज़ सेवा तक नहीं पहुँच पा रहा। इंटरनेट कनेक्शन देखिए।",
      unsupported: "इस ब्राउज़र में आवाज़ पहचानने की सुविधा नहीं है। Google Chrome इस्तेमाल कीजिए।",
      aborted: "सुनना बीच में रुक गया। माइक दबाकर फिर कोशिश कीजिए।",
      lang: "यह भाषा ब्राउज़र में उपलब्ध नहीं है। सेटिंग में दूसरी भाषा चुनिए।",
      start: "माइक शुरू नहीं हुआ। एक पल रुककर फिर दबाइए।", other: "माइक में गड़बड़ी हुई। फिर कोशिश कीजिए।",
    },
  },
  "en-IN": {
    app: "Dukaan Munshi", tagline: "Keep your ledger by speaking", due: "Total due", chipC: "Credit today", chipP: "Received today", tap: "Tap and speak",
    who: "Munshi ji", intro: "Tap the mic and say: “Sharma ji ko 200 ka udhaar”", replay: "Listen again", try: "Try:",
    c1: "Credit", c2: "Payment", c3: "Summary", c4: "List",
    cmd1: "Sharma ji ko 200 ka udhaar", cmd2: "Verma ji ne 500 diye", cmd3: "Aaj ka hisaab", cmd4: "Cheeni khatam ho rahi hai",
    yes: "Yes", no: "No", phName: "Customer name", phAmt: "Amount (₹)", fbCredit: "Gave credit", fbPay: "Received payment",
    hLedger: "Customers and dues", hSummary: "Today's summary", hList: "To buy", hSettings: "Settings",
    lLang: "Language", lShop: "Shop name", lTest: "Test: type a command", phCmd: "Sharma ji ko 200 ka udhaar",
    bRun: "Run command", bDemo: "Demo mode: 5 sample customers", bReset: "Erase everything",
    nHome: "Home", nLedger: "Ledger", nSummary: "Summary", nList: "List", nSettings: "Settings",
    aMic: "Tap the mic and speak", aTheme: "Switch light or dark mode",
    noCustomers: "No customers yet. Tap the mic and say your first entry.", emptyList: "The list is empty. Say: “Cheeni khatam ho rahi hai”.",
    stCredit: "Credit given", stPaid: "Money received", stCount: "Entries today", stTop: "Highest due",
    dueWord: "due", txCredit: "Credit", txPaid: "Paid", noTx: "No entries yet.", resetAsk: "Erase all records?",
    wakeOff: "Wake with “Munshi ji”", wakeOn: "Listening for “Munshi ji”",
    micOn: "Mic is on. Speak now…", voice: "Voice detected…",
    hint: {
      blocked: "Mic blocked. Chrome address bar: lock icon > Microphone > Allow, then refresh.",
      quiet: "Nothing heard. Speak close to the mic.",
      capture: "No working microphone found. Pick the right mic in your system sound settings and close apps using it.",
      network: "Chrome cannot reach its speech service. Check your internet connection.",
      unsupported: "This browser has no voice recognition. Use Google Chrome.",
      aborted: "Listening was interrupted. Tap the mic and try again.",
      lang: "This language is not supported by the browser. Try the other language in Settings.",
      start: "Could not start the mic. Wait a second and tap again.", other: "Mic error. Please try again.",
    },
  },
};
const S = (k) => UI[state.lang][k];
const DEFAULT_SHOPS = ["Dukaan Munshi", "दुकान मुंशी"];
const shopLabel = () => (DEFAULT_SHOPS.includes(state.shop) ? S("app") : state.shop);
let introShown = true;
function applyLang() {
  document.documentElement.lang = state.lang.slice(0, 2);
  document.title = S("app");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = S(el.dataset.i18n); });
  document.querySelectorAll("[data-ph]").forEach((el) => { el.placeholder = S(el.dataset.ph); });
  document.querySelectorAll("[data-aria]").forEach((el) => el.setAttribute("aria-label", S(el.dataset.aria)));
  document.querySelectorAll("[data-ck]").forEach((el) => { el.dataset.cmd = S(el.dataset.ck); });
  $("fbMsg").textContent = L().fb; $("detail").innerHTML = "";
  if (introShown) $("reply").textContent = S("intro");
  wakeUI(); if (wakeRec) { wakeStop(); wakeStart(); }
  render();
}

/* ---------- speech out and in ---------- */
function speak(text) {
  return new Promise((res) => {
    if (!("speechSynthesis" in window)) return res();
    wakeStop(); speechSynthesis.cancel();
    const done = () => { res(); wakeStart(); };
    const u = new SpeechSynthesisUtterance(text);
    u.lang = state.lang; u.onend = u.onerror = done;
    speechSynthesis.speak(u);
    setTimeout(done, 12000);
  });
}
function say(text, spoken = true) {
  $("reply").textContent = text; lastReply = text; introShown = false;
  return spoken ? speak(text) : Promise.resolve();
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen(ms = 8000) {
  return new Promise((resolve) => {
    if (!SR) return resolve({ error: "unsupported" });
    const rec = new SR();
    rec.lang = state.lang; rec.continuous = false; rec.interimResults = true; rec.maxAlternatives = 1;
    let done = false, lastText = "";
    const finish = (r) => {
      if (done) return;
      done = true; clearTimeout(timer); $("mic").classList.remove("on");
      try { rec.stop(); } catch (e) { /* already stopped */ }
      resolve(r);
    };
    const timer = setTimeout(() => finish({ error: "timeout" }), ms);
    abortListen = () => finish({ error: "abort" });
    rec.onaudiostart = () => { $("heard").textContent = S("micOn"); };
    rec.onspeechstart = () => { $("heard").textContent = S("voice"); };
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      lastText = r[0].transcript.trim();
      $("heard").textContent = "… " + lastText;
      if (r.isFinal) finish({ text: lastText });
    };
    rec.onerror = (e) => { console.log("speech error:", e.error); finish({ error: e.error }); };
    rec.onend = () => finish(lastText ? { text: lastText } : { error: "nospeech" });
    $("mic").classList.add("on");
    try { rec.start(); } catch (e) { finish({ error: "start" }); }
  });
}

/* ---------- understanding Hindi, Hinglish and English ---------- */
// Devanagari to rough Roman letters, so "शर्मा जी" and "Sharma ji" can be compared.
const DEV = { "अ": "a", "आ": "aa", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p", "फ": "f", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ँ": "n", "्": "", "़": "" };
"०१२३४५६७८९".split("").forEach((c, i) => { DEV[c] = String(i); });
const roman = (s) => s.toLowerCase().split("").map((c) => (c in DEV ? DEV[c] : c)).join("");
// A name key ignores vowels and titles, so Sharma / Sarma / शर्मा all become "srm".
const nameKey = (s) => roman(s).replace(/\b(ji|sahab|sahb|saab|bhai|didi)\b/g, "").replace(/sh/g, "s").replace(/[^a-z]/g, "").replace(/[aeiouh]/g, "");
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function findCustomers(name) {
  const k = nameKey(name);
  const exact = state.customers.filter((c) => nameKey(c.name) === k);
  if (exact.length) return exact;
  return state.customers.filter((c) => k.length > 2 && lev(nameKey(c.name), k) <= 1);
}
const NUM = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10, bees: 20, tees: 30, chalis: 40, pachas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90, dhai: 2.5, derh: 1.5, dedh: 1.5, एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, बीस: 20, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90, ढाई: 2.5, डेढ़: 1.5, डेढ: 1.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
function parseAmount(text) {
  const r = roman(text), digits = r.match(/\d+/);
  if (digits) return parseInt(digits[0], 10);
  let total = 0, cur = 0;
  for (const raw of text.toLowerCase().split(/\s+/)) {
    const w = raw in NUM ? raw : roman(raw);
    if (w in NUM) cur += NUM[w];
    else if (/^(sau|hundred|सौ)$/.test(raw) || w === "sau") cur = (cur || 1) * 100;
    else if (/^(hazaar|hazar|thousand|हज़ार|हजार)$/.test(raw) || /^haz/.test(w)) { total += (cur || 1) * 1000; cur = 0; }
  }
  return Math.round(total + cur) || null;
}
function parse(text) {
  const t = roman(text) + " " + text.toLowerCase();
  const m = text.match(/^(.+?)\s+(?:ko|ne|ka|ki|को|ने|का|की)(?:\s|$)/i);
  let name = m ? m[1].trim() : "";
  if (!m) { // no "ko/ne/ka": name = words before the first amount, "Rs" or action word
    const stop = /^(rs|rupaye|rupees?|आरएस|रुपये|रुपए|रुपया|सौ|sau|hazaar|हजार)$|\d|credit|kredit|क्रेडिट|udhaar|udhar|उधार|diye|diya|दिए|paid|jama|जमा|wapas|वापस|kitna|कितना|baaki|बाकी/i;
    const out = [];
    for (const w of text.split(/\s+/)) { if (stop.test(w) || w.toLowerCase() in NUM || roman(w) in NUM) break; out.push(w); }
    name = out.join(" ");
  }
  const rest = m ? text.slice(m[0].length) : text;
  let intent = null;
  const hasCredit = /udhaar|udhar|credit|kredit|उधार|उधर|क्रेडिट/.test(t);
  if (/galat|hata|undo|delete|गलत|हटा|डिलीट/.test(t)) intent = "undo";
  else if (/his+a+b|summary|हिसाब|सारांश/.test(t)) intent = "summary";
  else if (/khatam|khatm|khtm|finish|ending|खत्म|खतम/.test(t)) intent = "shopping";
  else if (/yaad|remind|याद/.test(t)) intent = "remind";
  else if (/kitna|ktna|baaki|baki|balance|कितना|बाकी|बैलेंस/.test(t)) intent = "balance";
  else if (/wapas|vapas|vaps|jama|jma|paid|payment|returned|chuka|वापस|जमा|चुका/.test(t)) intent = "payment";
  else if (hasCredit) intent = "credit";
  else if (/diye|diya|die|दिए|दिये|दिया|मिला|mila/.test(t)) intent = "payment";
  const item = text.split(/\s*(?:khatam|khatm|खत्म|खतम|finish|ending)/i)[0].trim();
  return { intent, name, amount: parseAmount(rest), item };
}
const title = (s) => (/[a-z]/i.test(s) ? s.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : s);

/* ---------- ledger actions ---------- */
function commit(name, type, amount) {
  let c = state.customers.find((x) => x.name === name);
  if (!c) { c = { name, phone: "", balance: 0 }; state.customers.push(c); }
  c.balance += type === "credit" ? amount : -amount;
  state.transactions.push({ customer: c.name, type, amount, time: Date.now() });
  save(); render();
  return c;
}
function todaySummary() {
  const day = new Date().toDateString();
  const tx = state.transactions.filter((t) => new Date(t.time).toDateString() === day);
  const sum = (type) => tx.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
  const top = [...state.customers].sort((a, b) => b.balance - a.balance)[0];
  return { credit: sum("credit"), paid: sum("payment"), count: tx.length, top: top && top.balance > 0 ? top : null };
}

/* ---------- on-screen questions: confirm and pick ---------- */
function confirmCard(text) {
  return new Promise(async (resolve) => {
    let settled = false;
    const end = (v) => { if (settled) return; settled = true; $("confirm").hidden = true; abortListen(); resolve(v); };
    $("confirmText").textContent = text; $("confirm").hidden = false;
    $("yes").onclick = () => end(true); $("no").onclick = () => end(false);
    await say(text);
    if (settled) return;
    const r = await listen(8000);
    if (settled) return;
    const hard = ["not-allowed", "service-not-allowed", "audio-capture", "network", "unsupported"];
    if (!r.text && hard.includes(r.error)) { setTimeout(() => end(false), 20000); return; } // mic broken: wait for the Haan/Nahi buttons
    const w = r.text ? roman(r.text) + " " + r.text : "";
    const no = /nahi|nahin|nhi|\bno\b|नहीं|नही/.test(w);
    end(/\b(haan|han|ha|yes|yeah|theek|thik|sahi|ok|okay)\b|हाँ|हां|ठीक|सही/.test(w) && !no);
  });
}
function pick(list, spoken) {
  return new Promise((res) => {
    const box = $("choices"), q = L().which(spoken);
    box.hidden = false;
    box.innerHTML = `<p>${esc(q)}</p>` + list.map((c, i) => `<button class="big" data-i="${i}">${esc(c.name)} · ${rupee(c.balance)}</button>`).join("");
    box.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      box.hidden = true; res(list[+b.dataset.i]);
    };
    say(q);
  });
}

/* ---------- commands ---------- */
async function handle(text) {
  $("heard").textContent = "“" + text + "”";
  const c = parse(text);
  if (!c.intent) return fail(L().nomatch);
  fails = 0; $("fallback").hidden = true;
  if (c.intent === "summary") {
    const s = todaySummary(); showView("summary");
    return say(L().summary(s.credit, s.paid, s.top));
  }
  if (c.intent === "shopping") {
    if (!c.item) return fail(L().unclear);
    state.shopping.push({ item: c.item, time: Date.now() }); save(); render();
    return say(L().shop(c.item));
  }
  if (c.intent === "undo") {
    const last = state.transactions[state.transactions.length - 1];
    if (!last) return say(L().noEntry);
    if (!(await confirmCard(L().askUndo(last)))) return say(L().cancelled);
    state.transactions.pop();
    const cu = state.customers.find((x) => x.name === last.customer);
    if (cu) cu.balance += last.type === "credit" ? -last.amount : last.amount;
    save(); render();
    return say(L().done);
  }
  if (!c.name) return fail(L().unclear);
  let matches = findCustomers(c.name), cust = matches[0];
  if (matches.length > 1) cust = await pick(matches, c.name);
  if (c.intent === "balance" || c.intent === "remind") {
    if (!cust) return say(L().noCust(c.name));
    if (c.intent === "balance") return say(L().bal(cust.name, cust.balance));
    return remind(cust);
  }
  if (!c.amount) return fail(L().unclear);
  const isNew = !cust, name = cust ? cust.name : title(c.name);
  const credit = c.intent === "credit";
  const ask = credit ? L().askCredit(name, c.amount, isNew) : L().askPay(name, c.amount);
  if (!(await confirmCard(ask))) return say(L().cancelled);
  if (c.amount > 5000 && !(await confirmCard(L().big))) return say(L().cancelled);
  const saved = commit(name, credit ? "credit" : "payment", c.amount);
  return say(L().saved(saved.name, saved.balance));
}
async function remind(cust) {
  if (!cust.phone) {
    await say(L().askPhone(cust.name));
    const r = await listen(10000);
    const num = r.text ? roman(r.text).replace(/\D/g, "").slice(-10) : "";
    if (num.length < 10) return fail(L().unclear);
    cust.phone = num; save();
  }
  const msg = encodeURIComponent(L().remind(cust.name, cust.balance));
  window.open(`https://wa.me/91${cust.phone}?text=${msg}`, "_blank");
  return say(L().done);
}
function fail(msg) {
  fails++;
  if (fails >= 2) showFallback(L().fb);
  return say(msg);
}
function showFallback(msg) {
  $("fbMsg").textContent = msg; $("fallback").hidden = false;
}

/* ---------- microphone button ---------- */
function micHint(code) {
  const h = S("hint");
  const tips = { "not-allowed": h.blocked, "service-not-allowed": h.blocked, nospeech: h.quiet, "no-speech": h.quiet, timeout: h.quiet, "audio-capture": h.capture, network: h.network, unsupported: h.unsupported, aborted: h.aborted, "language-not-supported": h.lang, start: h.start };
  return "[" + code + "] " + (tips[code] || h.other);
}
async function onMic() {
  if (busy) { abortListen(); return; }
  busy = true; speechSynthesis.cancel();
  if (wakeOn) { await wakeStop(); await new Promise((r) => setTimeout(r, 250)); }
  $("heard").textContent = ""; say(L().listening, false);
  const r = await listen(10000);
  try {
    if (r.text) await handle(r.text);
    else if (r.error !== "abort") {
      $("heard").textContent = micHint(r.error);
      if (["not-allowed", "service-not-allowed", "unsupported", "audio-capture", "network"].includes(r.error)) { showFallback(L().micOff); await say(L().micOff); }
      else await fail(L().unclear);
    }
  } finally { busy = false; wakeStart(); }
}

/* ---------- wake word: say "Munshi ji" and the mic opens by itself ---------- */
/* finds "munshi" even when mis-heard (mushi, munchi, monshi, मनशी ...); returns the word's index or -1 */
function wakeIndex(words) {
  return words.findIndex((w) => {
    const r = roman(w).replace(/[^a-z]/g, "");
    return r.length >= 4 && (lev(r, "munshi") <= 2 || lev(r, "munshiji") <= 2);
  });
}
const wakeWords = (txt) => txt.trim().split(/\s+/);
function wakeRest(txt) { // everything said after "Munshi (ji)"
  const w = wakeWords(txt), i = wakeIndex(w);
  if (i < 0) return txt;
  let rest = w.slice(i + 1);
  if (rest.length && /^(ji|जी)[,.!?।]*$/.test(roman(rest[0]).replace(/[^a-z]/g, "") === "ji" ? "ji" : rest[0])) rest = rest.slice(1);
  return rest.join(" ").replace(/^[\s,.!?।-]+/, "").trim();
}
let wakeOn = false, wakeRec = null, wakeTimer = null;
let wakeWanted = true, wakeDenied = false, byGesture = false; // wanted = what the shopkeeper chose; on = actually listening
function wakeUI() {
  $("wake").setAttribute("aria-pressed", String(wakeOn));
  $("wakeTxt").textContent = S(wakeOn ? "wakeOn" : "wakeOff");
}
function wakeSet(on, persist = true) {
  wakeOn = on; wakeUI();
  if (persist) { // the person tapped the switch: remember their choice
    wakeWanted = on;
    if (on) { wakeDenied = false; byGesture = true; }
    try { localStorage.setItem("munshi.wake", on ? "1" : "0"); } catch (e) { /* storage blocked */ }
  }
  if (on) { $("heard").textContent = S("wakeOn"); wakeStart(); } else wakeStop();
}
function wakeStop() {
  clearTimeout(wakeTimer);
  if (!wakeRec) return Promise.resolve();
  const r = wakeRec; wakeRec = null;
  return new Promise((res) => {
    r.onresult = r.onerror = null; r.onend = () => res();
    setTimeout(res, 700);
    try { r.abort(); } catch (e) { res(); }
  });
}
function wakeStart() {
  if (!SR || !wakeOn || busy || wakeRec || document.hidden) return;
  const rec = new SR(); wakeRec = rec;
  rec.lang = state.lang; rec.continuous = true; rec.interimResults = true;
  let seen = "", t = null;
  const fire = () => { clearTimeout(t); if (wakeRec !== rec) return; wakeStop().then(() => wakeFire(seen)); };
  rec.onresult = (e) => {
    const r = e.results[e.results.length - 1], txt = r[0].transcript;
    if (!busy) $("heard").textContent = "👂 " + txt;
    if (wakeIndex(wakeWords(txt)) < 0) return;
    seen = txt;
    if (r.isFinal) fire(); else { clearTimeout(t); t = setTimeout(fire, 1400); }
  };
  rec.onerror = (e) => {
    if (["not-allowed", "service-not-allowed", "audio-capture", "network"].includes(e.error)) {
      wakeRec = null;
      if (byGesture && /allowed/.test(e.error)) wakeDenied = true; // asked after a click and still refused
      wakeSet(false, false); $("heard").textContent = micHint(e.error);
    } else if (e.error !== "no-speech" && e.error !== "aborted") $("heard").textContent = "[" + e.error + "]";
  };
  rec.onend = () => {
    if (wakeRec !== rec) return;
    if (seen) return fire();
    wakeRec = null; wakeTimer = setTimeout(wakeStart, 150);
  };
  try { rec.start(); } catch (e) { wakeRec = null; }
}
async function wakeFire(txt) {
  const rest = wakeRest(txt);
  if (rest.split(/\s+/).length >= 2 && parse(rest).intent) { // "Munshi ji, Sharma ji ko 200 ka udhaar" in one breath
    busy = true;
    try { await handle(rest); } finally { busy = false; wakeStart(); }
  } else await onMic();
}

/* ---------- screens ---------- */
function showView(name) {
  document.querySelectorAll("main > section").forEach((s) => { s.hidden = s.id !== "view-" + name; });
  document.querySelectorAll("#nav button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.view === name)));
}
function showDetail(name) {
  const c = state.customers.find((x) => x.name === name);
  if (!c) return;
  const rows = state.transactions.filter((t) => t.customer === name).reverse();
  $("detail").innerHTML = `<h2>${esc(c.name)}: ${rupee(c.balance)} ${S("dueWord")}</h2>` + (rows.length
    ? rows.map((t) => `<div class="tx"><span>${new Date(t.time).toLocaleDateString("en-IN")}</span><span class="${t.type}">${t.type === "credit" ? S("txCredit") : S("txPaid")} ${rupee(t.amount)}</span></div>`).join("")
    : `<p>${S("noTx")}</p>`);
}
function render() {
  $("total").textContent = rupee(state.customers.reduce((s, c) => s + c.balance, 0));
  $("shopName").textContent = shopLabel();
  const sorted = [...state.customers].sort((a, b) => b.balance - a.balance);
  $("ledgerList").innerHTML = sorted.length
    ? sorted.map((c) => `<li><button data-name="${esc(c.name)}"><span class="av">${esc(c.name[0])}</span><span class="nm">${esc(c.name)}</span><b class="${c.balance > 0 ? "owe" : "clear"}">${rupee(c.balance)}</b></button></li>`).join("")
    : `<li class="empty">${esc(S("noCustomers"))}</li>`;
  $("names").innerHTML = state.customers.map((c) => `<option value="${esc(c.name)}">`).join("");
  const s = todaySummary();
  $("sumBody").innerHTML = `<div class="stat"><span>${S("stCredit")}</span><b>${rupee(s.credit)}</b></div><div class="stat"><span>${S("stPaid")}</span><b>${rupee(s.paid)}</b></div><div class="stat"><span>${S("stCount")}</span><b>${s.count}</b></div><div class="stat"><span>${S("stTop")}</span><b>${s.top ? esc(s.top.name) + " " + rupee(s.top.balance) : "-"}</b></div>`;
  $("shopList").innerHTML = state.shopping.length
    ? state.shopping.map((x) => `<li class="plain">${esc(x.item)}</li>`).join("")
    : `<li class="empty">${esc(S("emptyList"))}</li>`;
  $("chipCredit").textContent = rupee(s.credit); $("chipPaid").textContent = rupee(s.paid);
  $("shopInit").textContent = (shopLabel()[0] || "D").toUpperCase();
  $("lang").value = state.lang; $("shop").value = shopLabel();
}

/* ---------- start-up ---------- */
function init() {
  load(); applyLang(); showView("home");
  if (!SR) showFallback(L().micOff);
  $("mic").onclick = onMic;
  $("wake").hidden = !SR;
  $("wake").onclick = () => wakeSet(!wakeOn);
  document.addEventListener("visibilitychange", () => { if (document.hidden) wakeStop(); else wakeStart(); });
  try { wakeWanted = localStorage.getItem("munshi.wake") !== "0"; } catch (e) { /* storage blocked */ }
  if (SR && wakeWanted) wakeSet(true, false); // hands-free by default: starts when the page opens
  const arm = (e) => { // if Chrome blocked the silent start, the first touch anywhere starts it
    if (!SR || !wakeWanted || wakeOn || wakeDenied || (e.target.closest && e.target.closest("#wake"))) return;
    byGesture = true; wakeSet(true, false);
  };
  document.addEventListener("pointerdown", arm); document.addEventListener("keydown", arm);
  document.querySelectorAll("[data-cmd]").forEach((b) => { b.onclick = () => { if (!busy) handle(b.dataset.cmd); }; });
  $("theme").onclick = () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("munshi.theme", t); } catch (e) { /* storage blocked */ }
  };
  $("replay").onclick = () => lastReply && speak(lastReply);
  $("nav").onclick = (e) => { const b = e.target.closest("button"); if (b) showView(b.dataset.view); };
  $("ledgerList").onclick = (e) => { const b = e.target.closest("button"); if (b) showDetail(b.dataset.name); };
  $("lang").onchange = (e) => { state.lang = e.target.value; save(); speechSynthesis.cancel(); applyLang(); };
  $("shop").onchange = (e) => { state.shop = e.target.value.trim() || "Dukaan Munshi"; save(); render(); };
  $("testRun").onclick = () => { const v = $("testCmd").value.trim(); if (v) { showView("home"); handle(v); } };
  $("demo").onclick = () => { loadDemo(); showView("ledger"); };
  $("reset").onclick = () => {
    if (!confirm(S("resetAsk"))) return;
    state.customers = []; state.transactions = []; state.shopping = []; save(); render();
  };
  $("fallback").onsubmit = (e) => {
    e.preventDefault();
    const type = e.submitter && e.submitter.dataset.type, amt = parseInt($("fbAmt").value, 10);
    const typed = $("fbName").value.trim(), hit = findCustomers(typed)[0];
    if (!type || !amt || !typed) return;
    const c = commit(hit ? hit.name : title(typed), type, amt);
    say(L().saved(c.name, c.balance));
    $("fbAmt").value = ""; $("fbName").value = "";
  };
}
init();