import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const U = 0, F = 1, E = 2;
let W = 0;
const WCAP = 120000;
function pp(text) {
const lines = text.trim().split('\n');
const [w, h] = lines[0].split(' ').map(Number);
const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
return { W: w, H: h, rows: lines.slice(1, 1 + h).map(clue), cols: lines.slice(1 + h, 1 + h + w).map(clue) };
}
function vp(p, g) {
const clueOf = (cells) => { const o = []; let r = 0; for (const c of cells) { if (c === F) r++; else if (r) { o.push(r); r = 0; } } if (r) o.push(r); return o; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
for (let y = 0; y < p.H; y++) { const row = []; for (let x = 0; x < p.W; x++) row.push(g[y * p.W + x]); if (!same(clueOf(row), p.rows[y])) return false; }
for (let x = 0; x < p.W; x++) { const col = []; for (let y = 0; y < p.H; y++) col.push(g[y * p.W + x]); if (!same(clueOf(col), p.cols[x])) return false; }
return true;
}
function mw(maxL, maxK) {
return {
eb: new Int32Array(maxL + 1), fb: new Int32Array(maxL + 1),
fwd: new Uint8Array((maxK + 1) * (maxL + 1)),
bwd: new Uint8Array((maxK + 1) * (maxL + 2)),
canE: new Uint8Array(maxL), fm: new Int32Array(maxL + 1),
lp: new Float64Array(maxL + 1), le: new Float64Array(maxL + 1),
fwdF: new Float64Array((maxK + 1) * (maxL + 1)),
bwdF: new Float64Array((maxK + 1) * (maxL + 2)),
marg: new Float64Array(maxL),
qp: new Float64Array(maxL),
};
}
function sl(line, clue, out, ws) {
const L = line.length, k = clue.length;
const eb = ws.eb, fb = ws.fb;
eb[0] = 0; fb[0] = 0;
for (let i = 0; i < L; i++) { eb[i + 1] = eb[i] + (line[i] === E ? 1 : 0); fb[i + 1] = fb[i] + (line[i] === F ? 1 : 0); }
const noE = (a, b) => eb[b] - eb[a] === 0;
const noF = (a, b) => fb[b] - fb[a] === 0;
const W1 = L + 1;
const fwd = ws.fwd;
fwd.fill(0, 0, (k + 1) * W1);
for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
for (let j = 1; j <= k; j++) {
const len = clue[j - 1], base = j * W1, prev = (j - 1) * W1;
for (let i = 1; i <= L; i++) {
let ok = fwd[base + i - 1] === 1 && line[i - 1] !== F;
if (!ok) {
const s = i - len;
if (s >= 0 && noE(s, i)) {
if (j === 1) ok = fwd[s] === 1;
else ok = s >= 1 && line[s - 1] !== F && fwd[prev + s - 1] === 1;
}
}
fwd[base + i] = ok ? 1 : 0;
}
}
if (fwd[k * W1 + L] !== 1) return false;
const W2 = L + 2;
const bwd = ws.bwd;
bwd.fill(0, 0, (k + 1) * W2);
for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
for (let j = k - 1; j >= 0; j--) {
const len = clue[j], base = j * W2, nxt = (j + 1) * W2;
for (let i = L - 1; i >= 0; i--) {
let ok = line[i] !== F && bwd[base + i + 1] === 1;
if (!ok) {
const e = i + len;
if (e <= L && noE(i, e)) {
if (j === k - 1) ok = bwd[k * W2 + e] === 1;
else ok = e < L && line[e] !== F && bwd[nxt + e + 1] === 1;
}
}
bwd[base + i] = ok ? 1 : 0;
}
}
const canE = ws.canE; canE.fill(0, 0, L);
for (let c = 0; c < L; c++) {
if (line[c] === F) continue;
for (let j = 0; j <= k; j++) if (fwd[j * W1 + c] === 1 && bwd[j * W2 + c + 1] === 1) { canE[c] = 1; break; }
}
const fm = ws.fm; fm.fill(0, 0, L + 1);
for (let j = 0; j < k; j++) {
const len = clue[j];
for (let s = 0; s + len <= L; s++) {
if (!noE(s, s + len)) continue;
const left = j === 0 ? fwd[s] === 1 : s >= 1 && line[s - 1] !== F && fwd[j * W1 + s - 1] === 1;
if (!left) continue;
const e = s + len;
const right = j === k - 1 ? bwd[k * W2 + e] === 1 : e < L && line[e] !== F && bwd[(j + 1) * W2 + e + 1] === 1;
if (!right) continue;
fm[s]++; fm[e]--;
}
}
let run = 0;
for (let c = 0; c < L; c++) {
run += fm[c];
const f = run > 0, e = canE[c] === 1;
if (!f && !e) return false;
out[c] = f && e ? U : f ? F : E;
}
return true;
}
function ls(p, grid, ws, dr, dc) {
const { W: PW, H, rows, cols } = p;
const rowDirty = dr ?? new Uint8Array(H).fill(1);
const colDirty = dc ?? new Uint8Array(PW).fill(1);
const rowBuf = new Int8Array(PW), rowOut = new Int8Array(PW);
const colBuf = new Int8Array(H), colOut = new Int8Array(H);
for (let more = true; more;) {
more = false;
for (let y = 0; y < H; y++) {
if (!rowDirty[y]) continue; rowDirty[y] = 0;
let unk = 0;
for (let x = 0; x < PW; x++) { rowBuf[x] = grid[y * PW + x]; if (rowBuf[x] === U) unk++; }
if (unk === 0) continue;
if (++W > WCAP) return 'stuck';
if (!sl(rowBuf, rows[y], rowOut, ws)) return 'contradiction';
for (let x = 0; x < PW; x++) if (rowOut[x] !== rowBuf[x]) { grid[y * PW + x] = rowOut[x]; colDirty[x] = 1; more = true; }
}
for (let x = 0; x < PW; x++) {
if (!colDirty[x]) continue; colDirty[x] = 0;
let unk = 0;
for (let y = 0; y < H; y++) { colBuf[y] = grid[y * PW + x]; if (colBuf[y] === U) unk++; }
if (unk === 0) continue;
if (++W > WCAP) return 'stuck';
if (!sl(colBuf, cols[x], colOut, ws)) return 'contradiction';
for (let y = 0; y < H; y++) if (colOut[y] !== colBuf[y]) { grid[y * PW + x] = colOut[y]; rowDirty[y] = 1; more = true; }
}
}
for (let i = 0; i < grid.length; i++) if (grid[i] === U) return 'stuck';
return vp(p, grid) ? 'solved' : 'contradiction';
}
const cb = (v, lo = 1e-3, hi = 1 - 1e-3) => v < lo ? lo : v > hi ? hi : v;
const lb = (v) => Math.log(cb(v) / (1 - cb(v)));
const sb = (z) => 1 / (1 + Math.exp(-z));
function lm(line, clue, q, ws) {
const L = line.length, k = clue.length;
const qp = ws.qp;
for (let i = 0; i < L; i++) qp[i] = line[i] === F ? 0.999 : line[i] === E ? 0.001 : cb(q[i]);
const lp = ws.lp, le = ws.le;
for (let i = 0; i < L; i++) { lp[i + 1] = lp[i] + Math.log(qp[i]); le[i + 1] = le[i] + Math.log(1 - qp[i]); }
const prod = (a, b) => Math.exp(lp[b] - lp[a]);
const W1 = L + 1, W2 = L + 2;
const fwd = ws.fwdF;
fwd.fill(0, 0, (k + 1) * W1);
fwd[0] = 1;
for (let i = 0; i < L; i++) fwd[i + 1] = fwd[i] * (1 - qp[i]);
for (let j = 1; j <= k; j++) {
const len = clue[j - 1], base = j * W1, prev = (j - 1) * W1;
for (let i = 1; i <= L; i++) {
let v = fwd[base + i - 1] * (1 - qp[i - 1]);
const s = i - len;
if (s >= 0) {
const w = prod(s, i);
if (j === 1) v += Math.exp(le[s]) * w;
else if (s >= 1) v += fwd[prev + s - 1] * (1 - qp[s - 1]) * w;
}
fwd[base + i] = v;
}
}
const Z = fwd[k * W1 + L];
if (!(Z > 0)) return null;
const bwd = ws.bwdF;
bwd.fill(0, 0, (k + 1) * W2);
bwd[k * W2 + L] = 1;
for (let i = L - 1; i >= 0; i--) bwd[k * W2 + i] = bwd[k * W2 + i + 1] * (1 - qp[i]);
for (let j = k - 1; j >= 0; j--) {
const len = clue[j], base = j * W2, nxt = (j + 1) * W2;
for (let i = L - 1; i >= 0; i--) {
let v = (1 - qp[i]) * bwd[base + i + 1];
const e = i + len;
if (e <= L) {
const w = prod(i, e);
if (e === L) v += w * bwd[nxt + L];
else v += w * (1 - qp[e]) * bwd[nxt + e + 1];
}
bwd[base + i] = v;
}
}
const marg = ws.marg;
marg.fill(0, 0, L);
for (let j = 0; j < k; j++) {
const len = clue[j];
for (let s = 0; s + len <= L; s++) {
const w = prod(s, s + len);
let left;
if (j === 0) left = Math.exp(le[s]);
else left = s >= 1 ? fwd[j * W1 + s - 1] * (1 - qp[s - 1]) : 0;
if (left === 0) continue;
const e = s + len;
const right = e === L ? bwd[(j + 1) * W2 + L] : (1 - qp[e]) * bwd[(j + 1) * W2 + e + 1];
const contrib = left * w * right / Z;
for (let c = s; c < e; c++) marg[c] += contrib;
}
}
return marg;
}
function bp(p, grid, R, C, iters, damp, ws) {
const { W: PW, H, rows, cols } = p;
const qRow = new Float64Array(Math.max(PW, H));
const qCol = new Float64Array(Math.max(PW, H));
const line = new Int8Array(Math.max(PW, H));
const cavity = (m, q) => {
const qq = cb(q, 1e-3, 1 - 1e-3), mm = cb(m, 1e-6, 1 - 1e-6);
const a = mm / qq, b = (1 - mm) / (1 - qq);
return a / (a + b);
};
for (let it = 0; it < iters; it++) {
if (W > WCAP) return;
for (let y = 0; y < H; y++) {
for (let x = 0; x < PW; x++) { line[x] = grid[y * PW + x]; qRow[x] = C[y * PW + x]; }
if (++W > WCAP) return;
const m = lm(line, rows[y], qRow, ws);
if (!m) continue;
for (let x = 0; x < PW; x++) R[y * PW + x] = sb(damp * lb(R[y * PW + x]) + (1 - damp) * lb(cavity(m[x], qRow[x])));
}
for (let x = 0; x < PW; x++) {
for (let y = 0; y < H; y++) { line[y] = grid[y * PW + x]; qCol[y] = R[y * PW + x]; }
if (++W > WCAP) return;
const m = lm(line, cols[x], qCol, ws);
if (!m) continue;
for (let y = 0; y < H; y++) C[y * PW + x] = sb(damp * lb(C[y * PW + x]) + (1 - damp) * lb(cavity(m[y], qCol[y])));
}
}
}
function cm(R, C, i) {
const r = cb(R[i]), c = cb(C[i]);
return (r * c) / (r * c + (1 - r) * (1 - c));
}
function dc(p, iters, damp, ws) {
const { W: PW, H } = p;
let grid = new Int8Array(PW * H);
let st = ls(p, grid, ws);
if (st === 'solved') return { solved: true, grid };
if (st !== 'stuck' || W > WCAP) return { solved: false, grid };
const R = new Float64Array(PW * H).fill(0.5), C = new Float64Array(PW * H).fill(0.5);
bp(p, grid, R, C, iters, damp, ws);
if (W > WCAP) return { solved: false, grid };
const order = [];
for (let i = 0; i < grid.length; i++) if (grid[i] === U) order.push(i);
order.sort((a, b) => Math.abs(cm(R, C, b) - 0.5) - Math.abs(cm(R, C, a) - 0.5));
for (const cell of order) {
if (grid[cell] !== U) continue;
if (W > WCAP) break;
const likely = cm(R, C, cell) >= 0.5 ? F : E;
const other = likely === F ? E : F;
const y = (cell / PW) | 0, x = cell % PW;
let g2 = grid.slice(); g2[cell] = likely;
const dr = new Uint8Array(H), dc = new Uint8Array(PW);
dr[y] = 1; dc[x] = 1;
let s2 = ls(p, g2, ws, dr, dc);
if (s2 === 'contradiction') {
let g3 = grid.slice(); g3[cell] = other;
const dr3 = new Uint8Array(H), dc3 = new Uint8Array(PW);
dr3[y] = 1; dc3[x] = 1;
let s3 = ls(p, g3, ws, dr3, dc3);
if (s3 === 'contradiction') return { solved: false, grid };
grid = g3;
if (s3 === 'solved') return { solved: true, grid };
} else {
grid = g2;
if (s2 === 'solved') return { solved: true, grid };
}
}
return { solved: false, grid };
}
function bc(p, grid) {
const { W: PW, H } = p;
let best = -1, bestN = Infinity;
for (let y = 0; y < H; y++) { let n = 0, first = -1; for (let x = 0; x < PW; x++) if (grid[y * PW + x] === U) { n++; if (first < 0) first = y * PW + x; } if (n > 0 && n < bestN) { bestN = n; best = first; } }
for (let x = 0; x < PW; x++) { let n = 0, first = -1; for (let y = 0; y < H; y++) if (grid[y * PW + x] === U) { n++; if (first < 0) first = y * PW + x; } if (n > 0 && n < bestN) { bestN = n; best = first; } }
return best;
}
function ds(p, ws) {
let sol = null;
const visit = (grid) => {
if (sol || W > WCAP) return;
const st = ls(p, grid, ws);
if (st === 'solved') { sol = grid; return; }
if (st !== 'stuck') return;
const cell = bc(p, grid);
if (cell < 0) return;
for (const v of [F, E]) {
if (sol || W > WCAP) return;
const g = grid.slice(); g[cell] = v; visit(g);
}
};
visit(new Int8Array(p.W * p.H));
return sol;
}
function sp(p) {
const maxL = Math.max(p.W, p.H);
const maxK = Math.max(...p.rows.map((r) => r.length), ...p.cols.map((c) => c.length), 1);
const ws = mw(maxL, maxK);
for (const [iters, damp] of [[20, 0.5], [60, 0.5], [20, 0.2]]) {
if (W > WCAP) break;
const r = dc(p, iters, damp, ws);
if (r.solved) return r.grid;
}
if (p.W * p.H <= 2500 && W <= WCAP) {
const sol = ds(p, ws);
if (sol) return sol;
}
const grid = new Int8Array(p.W * p.H);
ls(p, grid, ws);
return grid;
}
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const id of readdirSync(I).sort()) {
let puzzle;
try { puzzle = pp(readFileSync(join(I, id, 'puzzle.txt'), 'utf8')); } catch { continue; }
const grid = sp(puzzle);
const lines = [];
for (let y = 0; y < puzzle.H; y++) {
let s = '';
for (let x = 0; x < puzzle.W; x++) s += grid[y * puzzle.W + x] === F ? '#' : '.';
lines.push(s);
}
mkdirSync(join(O, id), { recursive: true });
writeFileSync(join(O, id, 'solution.txt'), lines.join('\n') + '\n');
}