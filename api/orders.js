const { db, me, price } = require('./_lib');
const { ObjectId } = require('mongodb');
const STATUS = ['new', 'making', 'done', 'cancelled'];
module.exports = async (req, res) => {
  try {
    const u = me(req), d = await db(), col = d.collection('orders');
    if (req.method === 'POST') { // customer (guest or logged in)
      const b = req.body || {};
      const name = String(b.name || '').trim().slice(0, 60), phone = String(b.phone || '').trim().slice(0, 20);
      if (!name || !phone || !Array.isArray(b.items) || !b.items.length || b.items.length > 20) return res.status(400).json({ error: 'bad order' });
      const items = b.items.map(i => ({ text: String(i.text).slice(0, 200), price: price(+i.s || 1, +i.t || 1) }));
      const r = await d.collection('counters').findOneAndUpdate({ _id: 'order' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
      const o = { no: r.seq, name, phone, items, total: items.reduce((s, i) => s + i.price, 0), status: 'new', paid: false, userId: u ? u.id : null, createdAt: new Date() };
      await col.insertOne(o);
      return res.json({ no: o.no, total: o.total });
    }
    if (!u) return res.status(401).json({ error: 'login' });
    if (req.method === 'GET') {
      if (u.role !== 'admin') return res.json(await col.find({ userId: u.id }).sort({ createdAt: -1 }).limit(20).project({ userId: 0 }).toArray());
      const t = new Date(Date.now() + 7 * 36e5); t.setUTCHours(0, 0, 0, 0); // start of today, Bangkok
      const since = req.query.all ? new Date(0) : new Date(t - 7 * 36e5);
      return res.json(await col.find({ createdAt: { $gte: since } }).sort({ no: 1 }).limit(500).toArray());
    }
    if (req.method === 'PATCH' && u.role === 'admin') {
      const b = req.body || {}, set = {};
      if (STATUS.includes(b.status)) set.status = b.status;
      if (typeof b.paid === 'boolean') set.paid = b.paid;
      await col.updateOne({ _id: new ObjectId(String(b.id)) }, { $set: set });
      return res.json({ ok: 1 });
    }
    res.status(403).json({ error: 'forbidden' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'server' }); }
};
