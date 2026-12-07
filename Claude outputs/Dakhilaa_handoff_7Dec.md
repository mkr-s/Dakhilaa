# Dakhilaa — session handoff (naye chat me paste karo)

_Last updated: 7 Dec 2026_

## Mere baare me / kaise kaam karna hai
- Main Mukesh, Dakhilaa (dakhilaa.com, JEE prep platform) ka owner. Physics faculty, JEE/NEET 10+ saal.
- Jawab **Hinglish** me do. Jahan sahi lage, **contrarian view** bhi do, sirf haan me haan mat milao.
- Main **beginner coder** hoon → har kaam **click-by-click Hinglish steps** me samjhao.
- Deploy: **GitHub Desktop → Push → Vercel** auto-deploy. Sirf **free tiers**.
- Claude desktop app se computer connected ho to files seedha `C:\Users\Lenovo\Dakhilaa` me likh sakte ho (pehle taaza copy lekar check karo).

## Pakke niyam (hamesha)
- **Koi external source ka naam kahin nahi** (kisi doosri website/coaching ka naam, watermark, credit — kuch nahi).
- Watermark sirf **Dakhilaa** ka. Doosri company ka watermark **mitaya nahi jaata** — question ko **khud dobara type/redraw** karte hain.
- Fake stats nahi. Content me minors nahi. Brand logos nahi.
- Footer: **"Score nahi, galti ka reason batata hai."** + dakhilaa.com
- Private mock JSONs, zip, solutions **kabhi GitHub repo me nahi** — sirf `C:\Users\Lenovo\Documents\Dakhilaa_PRIVATE_Crash_Mocks`.
- Naye tests/features se **purani purchases, attempts, records par koi asar nahi**.

## 6–7 Dec ko kya bana (sab `Dakhilaa` folder me, PUSH BAAKI)
**SEO keyword research**
- Sheet "Dakhilaa JEE Keyword Map (1000)" (Claude artifact): Keywords tab (1000, priority Planner data se formula), Planner data (117), Planner volumes.
- Sabse bade mauke: percentile/rank predictor (10K–1L, Low comp), PYQ (10K–1L), mock test free/online.

**Naye pages**
- Tools: `jee-main-percentile-predictor.html` (official 2026 data: 15,38,468 candidates, cutoffs), `jee-main-score-calculator.html` (+4/−1 dono sections).
- Dec–Jan: `jee-main-mock-test-2027.html`, `jee-main-2027-exam-day-guide.html`, `jee-main-2027-paper-solutions.html` (khaali hub — exam ke din har shift ka page banana hai).
- `jee-main-2027-syllabus.html`, `jee-main-passing-marks.html`, `how-to-prepare-for-jee-main.html`.
- PYQ: `jee-main-pyq.html` hub + 8 chapter pages (electrostatics, current electricity, ray optics, chemical bonding, chemical kinetics, electrochemistry, solutions, sequence & series) = 95 questions, sab dobara type kiye, answers check kiye.
- Updated: percentile-vs-rank blog (2026 official numbers), last-30-days (2027), sitemap.xml, homepage (nav "Rank Predictor", blog strip, footer links).

**App (app.html) — watermark fix ka system**
- `converted_text.json` me kisi image path ke liye text version ho to app **har jagah** (practice, mocks, review, history) image ki jagah text dikhata hai (MutationObserver, `cvSwapImg`). Question: `{"format":"text","stem","opts"}`. Solution image: `{"format":"sol","html"}`.
- Free tests (diagnostic, daily, subject test, free question bank) ab **sirf converted questions** se bante hain (`cvOnly`).
- Galat answer key theek ki: `math_sequences_and_series_q13` (225k wala) → answer (2) [k=27], `mains_bank/mains_mocks.json` me.

## Watermark conversion ka status
| Bank | Done | Baaki |
|---|---|---|
| `questions/` (diagnostic, 2024 papers) | 257 / 1200 (27 Jan S1 poora, sirf diagram wale 2 baaki) | 943 |
| `mains_bank/` chapter-wise (2019) | 95 / 1842 (+95 solutions) | 1747 questions + 1747 solution images |
| `mains11_bank/` | 0 | ~1727 images |
| `adv_bank/`, `adv_q/` | 0 | 2000+ images |
- **Ho gaya (7 Dec):** `mains_bank` ke 10 hataye gaye chapters chapter-practice se hide; 19 tooti images hataayi. 18 full mocks me 146 questions badle (same subject, syllabus ke andar) — har mock ki ginti same (74/75). Mock 13 ka duplicate theek.
- `mains11_bank` me abhi yahi check baaki hai (mocks ki ginti kam nahi honi chahiye).
- Conversion ka tareeka: `questions/q_<paper>_<n>.png` ke liye `converted_text.json` me `{"format":"text","stem","opts"}`; answer `questions.json` ke `correct` (0-based) se milao. Diagram wale questions abhi image rehne do. Degree ke liye `^\circ` (na ki `\,^\circ`).
- Electrochemistry 11 Jan (Ag/Au "per electron" wala) ki bank key doubtful.

## Mujhe check karna hai (pending)
- [ ] **GitHub Desktop se push** (~35 files). Phir Search Console me sitemap.xml submit + naye pages Request indexing.
- [ ] Push ke baad app me diagnostic aur ek chapter practice khol kar dekhna (Electrostatics Q1 text me dikhna chahiye).
- [ ] Purane pending: Firestore rules Publish, Razorpay webhook + secret + Redeploy, ₹899 test payment, partners se UPI.
- [ ] 31 Jan 2027 ke baad mock-test page ki "₹999, access till 31 Jan" line update.

## Agla kaam (order)
1. `questions/` ke baaki 1001 diagnostic questions convert (sabse zyada students dekhte hain).
2. `mains_bank` — pehle syllabus ke andar wale chapters; hataye gaye chapters hide.
3. PYQ pages me 2024 ke questions jodna; baaki chapters ke PYQ pages.
4. `mains11_bank`, `adv_bank`.

Score nahi, galti ka reason batata hai. — dakhilaa.com
