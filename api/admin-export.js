// Owner-only: returns one row per signed-up student, for the "Download Excel"
// button in partner.html → Admin. Reads only; changes nothing.
// Sources: Firebase Auth (signup / last login), users/{uid} (profile, plan, course),
// crash_attempts (mocks done, best and average score), referrals/{uid} (invited by).
//
// Env: FIREBASE_SERVICE_ACCOUNT_B64
var _fb = require("./_firebase");
var OWNER_EMAIL = "mukeshit3043@gmail.com";
var OWNER_PHONE = "+919599105264";   // same owner as firestore.rules

function iso(ms) {
  if (!ms) return "";
  // Indian time, "YYYY-MM-DD HH:MM"
  var d = new Date(+ms + 5.5 * 3600 * 1000);
  return d.toISOString().slice(0, 16).replace("T", " ");
}
function tsMs(v) {
  if (!v) return 0;
  if (typeof v === "number") return v;
  if (v.toMillis) return v.toMillis();
  var t = Date.parse(v); return isNaN(t) ? 0 : t;
}

module.exports = async function (req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") { res.status(200).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }

  var admin, dec;
  try {
    admin = _fb.getAdmin();
    var h = req.headers.authorization || "";
    dec = await admin.auth().verifyIdToken(h.indexOf("Bearer ") === 0 ? h.slice(7) : "");
  } catch (e) { res.status(401).json({ error: "Not signed in." }); return; }
  if (dec.email !== OWNER_EMAIL && dec.phone_number !== OWNER_PHONE) { res.status(403).json({ error: "Owner only." }); return; }

  try {
    var db = admin.firestore();

    // 1) Every login account
    var auth = {}, token;
    do {
      var page = await admin.auth().listUsers(1000, token);
      page.users.forEach(function (u) {
        auth[u.uid] = {
          created: Date.parse(u.metadata.creationTime) || 0,
          last: Date.parse(u.metadata.lastSignInTime) || 0,
          email: u.email || "", phone: u.phoneNumber || "",
          via: (u.providerData || []).map(function (p) { return p.providerId.replace(".com", ""); }).join(", ") || (u.phoneNumber ? "phone" : "")
        };
      });
      token = page.pageToken;
    } while (token);

    // 2) Profiles
    var users = {};
    (await db.collection("users").get()).forEach(function (d) { users[d.id] = d.data() || {}; });

    // 3) Crash course mocks (only the fields needed)
    var mocks = {};
    (await db.collection("crash_attempts").select("uid", "marks", "at").get()).forEach(function (d) {
      var a = d.data() || {}; if (!a.uid) return;
      var m = mocks[a.uid] || (mocks[a.uid] = { n: 0, sum: 0, best: null, last: 0 });
      var mk = +a.marks || 0;
      m.n += 1; m.sum += mk; m.best = m.best === null ? mk : Math.max(m.best, mk); m.last = Math.max(m.last, +a.at || 0);
    });

    // 4) Who invited whom (invite links)
    var inv = {};
    try { (await db.collection("referrals").get()).forEach(function (d) { inv[d.id] = (d.data() || {}).referrer || ""; }); } catch (e) {}

    var uids = {};
    Object.keys(auth).forEach(function (k) { uids[k] = 1; });
    Object.keys(users).forEach(function (k) { uids[k] = 1; });

    var rows = Object.keys(uids).map(function (uid) {
      var a = auth[uid] || {}, u = users[uid] || {}, m = mocks[uid] || { n: 0, sum: 0, best: null, last: 0 };
      var qs = +u.questionsSolved || 0, ok = +u.correctAnswers || 0;
      var mob = u.mobile || (a.phone || "").replace(/^\+91/, "");
      var by = inv[uid] || "";
      return {
        "Name": u.name || "",
        "Mobile": mob,
        "Email": u.email || a.email || "",
        "Instagram": u.instagram || "",
        "Signed up (IST)": iso(a.created),
        "Last login (IST)": iso(a.last),
        "Login via": a.via || "",
        "Crash course bought": u.crash27 ? "Yes" : "No",
        "Crash course since (IST)": iso(tsMs(u.crash27Since)),
        "Yearly plan": u.planName || "",
        "Plan since (IST)": iso(tsMs(u.planSince)),
        "Plan source": u.planSource || "",
        "Institute code": u.lastCode || "",
        "Crash mocks done": m.n,
        "Best mock score": m.best === null ? "" : m.best,
        "Avg mock score": m.n ? Math.round(m.sum / m.n) : "",
        "Last mock (IST)": iso(m.last),
        "Practice tests taken": +u.testsTaken || 0,
        "Questions solved": qs,
        "Accuracy %": qs ? Math.round(100 * ok / qs) : "",
        "Diagnostics taken": +u.diagCount || 0,
        "Invited by": by ? ((users[by] && users[by].name) || by) : "",
        "User ID": uid
      };
    });
    rows.sort(function (x, y) { return (y["Signed up (IST)"] || "").localeCompare(x["Signed up (IST)"] || ""); });

    res.status(200).json({ ok: true, generated: iso(Date.now()), count: rows.length, rows: rows });
  } catch (e) {
    res.status(500).json({ error: "Could not build the export: " + (e && e.message || e) });
  }
};
