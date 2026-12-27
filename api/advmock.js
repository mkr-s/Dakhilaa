// New JEE Advanced mocks by class (dropper / Class 12 / Class 11) — Vercel serverless function.
// Same idea as api/crash.js: papers are served only to students on the right plan, and
// answers + solutions reach the browser only after that student submits.
// It never reads or writes crash_*, old mock files, purchases or older attempts.
//
// POST /api/advmock   Authorization: Bearer <Firebase ID token>
//   { action:"list" }                              -> live mocks for my plan + my last result
//   { action:"start",  mock:"dr01" }               -> question paper (no answers)
//   { action:"submit", mock:"dr01", picks:[...] }  -> marks + answers + solutions
//   { action:"review", mock:"dr01" }               -> my last picks + answers + solutions
//   { action:"import", id, no, title, paper, key } -> owner only
//
// Firestore (Admin SDK only; browsers are blocked by the default-deny rules):
//   advx_papers/{id} · advx_keys/{id} · advx_meta/index · advx_attempts/{uid_id}
var _fb = require("./_firebase");
var OWNER_EMAIL = "mukeshit3043@gmail.com";
var OWNER_PHONE = "+919599105264";
var PLAN = { dr: "dropper", tw: "grade12", el: "grade11" }; // id prefix -> plan
var MARKS = { single: [3, -1], multiple: [4, -2], numerical: [4, 0], matching: [4, -1] }; // 180 per paper

function send(res, code, obj) { res.status(code).json(obj); }
function planOf(id) { return PLAN[id.slice(0, 2)]; }

function markOne(q, k, p) {
  var mk = MARKS[q.t];
  if (q.t === "multiple") {
    var s = String(p || "").replace(/[^A-D]/g, "").split("").filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (!s.length) return 0;
    if (s.some(function (x) { return k.a.indexOf(x) < 0; })) return mk[1];
    return s.length === k.a.length ? mk[0] : s.length;
  }
  if (p === null || p === undefined || p === "") return 0;
  if (q.t === "numerical") { var v = parseFloat(p); return !isNaN(v) && v >= k.lo - 1e-9 && v <= k.hi + 1e-9 ? mk[0] : 0; }
  return String(p) === k.a ? mk[0] : mk[1];
}

module.exports = async function (req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  var b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  var admin, db, dec;
  try {
    admin = _fb.getAdmin(); db = admin.firestore();
    var h = req.headers.authorization || "";
    dec = await admin.auth().verifyIdToken(h.indexOf("Bearer ") === 0 ? h.slice(7) : "");
  } catch (e) { return send(res, 401, { error: "Please log in again." }); }
  var uid = dec.uid;
  var owner = (dec.email === OWNER_EMAIL && dec.email_verified === true) || dec.phone_number === OWNER_PHONE;

  try {
    if (b.action === "import") {
      if (!owner) return send(res, 403, { error: "Owner only." });
      var id = String(b.id || "");
      if (!/^(dr|tw|el)\d{2}$/.test(id) || !Array.isArray(b.paper) || !Array.isArray(b.key) || b.paper.length !== 48 || b.key.length !== 48) return send(res, 400, { error: "Not a valid Advanced mock file." });
      // Never replace a paper that a student has already attempted.
      var was = await db.collection("advx_papers").doc(id).get();
      if (was.exists) {
        var t = await db.collection("advx_attempts").where("mock", "==", id).limit(1).get();
        if (!t.empty) {
          // Same questions, same options, same answers: only the solution text and the reasons may be updated.
          var ok = (await db.collection("advx_keys").doc(id).get()).data().key;
          var core = function (k) { return [k.a || "", k.v || "", k.lo === undefined ? "" : k.lo, k.hi === undefined ? "" : k.hi].join("~"); };
          var face = function (q) { return JSON.stringify([q.n, q.s, q.t, q.q, q.o || 0, q.l1 || 0, q.l2 || 0]); };
          if (was.data().qs.every(function (q, i) { return face(q) === face(b.paper[i]) && core(ok[i]) === core(b.key[i]); })) {
            await db.collection("advx_keys").doc(id).set({ key: b.key });
            return send(res, 200, { ok: true, id: id, questions: 48, note: "solutions updated, marks unchanged" });
          }
        }
        if (!t.empty) return send(res, 409, { error: id + " already has student attempts, so it was NOT replaced." });
      }
      await db.collection("advx_papers").doc(id).set({ no: +b.no || 0, title: String(b.title || id), qs: b.paper });
      await db.collection("advx_keys").doc(id).set({ key: b.key });
      await db.collection("advx_meta").doc("index").set({ ids: admin.firestore.FieldValue.arrayUnion(id), updated: Date.now() }, { merge: true });
      return send(res, 200, { ok: true, id: id, questions: 48 });
    }

    var u = await db.collection("users").doc(uid).get();
    var plan = u.exists ? (u.data().plan || "") : "";

    if (b.action === "list") {
      var m = await db.collection("advx_meta").doc("index").get();
      var ids = (m.exists ? m.data().ids || [] : []).filter(function (x) { return owner || planOf(x) === plan; }).sort();
      var mine = {};
      if (ids.length) (await db.collection("advx_attempts").where("uid", "==", uid).get()).forEach(function (d) { var a = d.data(); mine[a.mock] = { marks: a.marks, n: a.n, at: a.at }; });
      return send(res, 200, { ids: ids, attempts: mine, owner: owner });
    }

    var mock = String(b.mock || "");
    if (!/^(dr|tw|el)\d{2}$/.test(mock)) return send(res, 400, { error: "Unknown mock." });
    if (!owner && planOf(mock) !== plan) return send(res, 403, { error: "This mock is not part of your plan." });
    var ps = await db.collection("advx_papers").doc(mock).get();
    if (!ps.exists) return send(res, 404, { error: "This mock is not live yet." });
    var qs = ps.data().qs, aref = db.collection("advx_attempts").doc(uid + "_" + mock);

    if (b.action === "start") return send(res, 200, { mock: mock, title: ps.data().title, qs: qs });

    var key = (await db.collection("advx_keys").doc(mock).get()).data().key;
    if (b.action === "submit") {
      var picks = qs.map(function (q, i) { var p = Array.isArray(b.picks) ? b.picks[i] : null; return p === null || p === undefined ? "" : String(p).slice(0, 14); });
      var marks = 0; qs.forEach(function (q, i) { marks += markOne(q, key[i], picks[i]); });
      var old = await aref.get();
      await aref.set({ uid: uid, mock: mock, picks: picks, marks: marks, at: Date.now(), n: (old.exists ? old.data().n || 0 : 0) + 1, best: Math.max(marks, old.exists ? old.data().best : -999) });
      return send(res, 200, { marks: marks, key: key });
    }
    if (b.action === "review") {
      var a = await aref.get();
      if (!a.exists) return send(res, 404, { error: "Attempt this mock first." });
      return send(res, 200, { title: ps.data().title, qs: qs, key: key, picks: a.data().picks, marks: a.data().marks });
    }
    return send(res, 400, { error: "Unknown action." });
  } catch (e) { return send(res, 500, { error: "Server error. Please try again." }); }
};
