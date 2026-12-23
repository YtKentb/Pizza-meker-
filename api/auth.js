const { db, hash, check, sign, me, cookie } = require('./_lib');
module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') { const u = me(req); return res.json(u ? { id: u.id, role: u.role, name: u.name } : {}); }
    const b = req.body || {}, d = await db(), users = d.collection('users');
    const email = String(b.email || '').trim().toLowerCase();
    if (b.a === 'logout') { cookie(res, '', 0); return res.json({ ok: 1 }); }
    let u;
    if (b.a === 'register') {
      if (!/^\S+@\S+\.\S+$/.test(email) || String(b.password || '').length < 8) return res.status(400).json({ error: 'อีเมลไม่ถูกต้อง หรือรหัสผ่านสั้นกว่า 8 ตัว' });
      await users.createIndex({ email: 1 }, { unique: true });
      const role = email === (process.env.ADMIN_EMAIL || '').toLowerCase() ? 'admin' : 'customer';
      u = { email, name: String(b.name || '').slice(0, 60), phone: String(b.phone || '').slice(0, 20), role, pw: hash(b.password), createdAt: new Date() };
      try { u._id = (await users.insertOne(u)).insertedId; } catch (e) { return res.status(409).json({ error: 'อีเมลนี้มีบัญชีแล้ว' }); }
    } else {
      u = await users.findOne({ email });
      if (!u || !check(String(b.password || ''), u.pw)) return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }
    cookie(res, sign({ id: String(u._id), role: u.role, name: u.name, exp: Date.now() + 30 * 864e5 }), 30 * 864e5 / 1000);
    res.json({ role: u.role, name: u.name });
  } catch (e) { console.error(e); res.status(500).json({ error: 'server' }); }
};
