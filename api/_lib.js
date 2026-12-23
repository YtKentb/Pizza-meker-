const c = require('crypto');
let cl;
exports.db = async () => {
  const { MongoClient } = require('mongodb');
  cl = cl || new MongoClient(process.env.MONGODB_URI).connect();
  return (await cl).db('pizzameker');
};
exports.hash = (pw) => { const s = c.randomBytes(16).toString('hex'); return s + ':' + c.scryptSync(pw, s, 32).toString('hex'); };
exports.check = (pw, h) => { const [s, k] = h.split(':'); const x = c.scryptSync(pw, s, 32); return c.timingSafeEqual(x, Buffer.from(k, 'hex')); };
const mac = (p) => c.createHmac('sha256', process.env.SECRET).update(p).digest('base64url');
exports.sign = (o) => { const p = Buffer.from(JSON.stringify(o)).toString('base64url'); return p + '.' + mac(p); };
exports.me = (req) => {
  const m = /(?:^|; )pm=([^;]+)/.exec(req.headers.cookie || ''); if (!m) return null;
  const [p, s] = m[1].split('.'); if (!p || !s) return null;
  const e = mac(p); if (s.length !== e.length || !c.timingSafeEqual(Buffer.from(s), Buffer.from(e))) return null;
  const o = JSON.parse(Buffer.from(p, 'base64url')); return o.exp > Date.now() ? o : null;
};
exports.cookie = (res, v, age) => res.setHeader('Set-Cookie', `pm=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`);
// Prices: keep in sync with public/index.html
exports.price = (s, t) => 35 + (Math.max(1, s) - 1) * 5 + (Math.max(1, t) - 1) * 7;
