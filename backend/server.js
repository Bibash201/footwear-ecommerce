const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Stripe = require('stripe');

const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'dev_jwt_secret';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'dev_refresh_secret';
const STRIPE_SECRET = process.env.STRIPE_SECRET || '';
const stripe = STRIPE_SECRET ? Stripe(STRIPE_SECRET) : null;

// Optional Cloudinary config (uploads to cloud if CLOUDINARY_URL set)
const CLOUDINARY_URL = process.env.CLOUDINARY_URL || '';
let cloudinary = null;
if(CLOUDINARY_URL){
  try { cloudinary = require('cloudinary').v2; cloudinary.config({ cloudinary_url: CLOUDINARY_URL }); console.log('Cloudinary configured'); } catch(e){ console.log('Cloudinary package missing or config error', e.message); }
}
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if(!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

const upload = multer({ dest: UPLOAD_DIR });

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, 'public')));

// promisified helpers
const run = (sql, params=[]) => new Promise((res, rej) => db.run(sql, params, function(err){ if(err) rej(err); else res(this); }));
const get = (sql, params=[]) => new Promise((res, rej) => db.get(sql, params, (err,row)=> err?rej(err):res(row)));
const all = (sql, params=[]) => new Promise((res, rej) => db.all(sql, params, (err,rows)=> err?rej(err):res(rows)));

// Auth middleware
function auth(req,res,next){
  const header = req.headers.authorization;
  if(!header) return res.status(401).json({error:'Missing auth header'});
  const token = header.split(' ')[1];
  try{
    const payload = jwt.verify(token, SECRET);
    req.user = payload;
    next();
  }catch(e){
    return res.status(401).json({error:'Invalid token'});
  }
}

async function adminOnly(req,res,next){
  if(!req.user) return res.status(401).json({error:'Auth required'});
  const u = await get('SELECT is_admin FROM users WHERE id = ?', [req.user.id]);
  if(!u || !u.is_admin) return res.status(403).json({error:'Admin only'});
  next();
}

// Products with search, category, pagination
app.get('/api/products', async (req,res) => {
  try{
    let {q,category,page,limit} = req.query;
    page = parseInt(page||1); limit = parseInt(limit||12);
    const offset = (page-1)*limit;
    let where = [];
    let params = [];
    if(q){ where.push('(title LIKE ? OR description LIKE ?)'); params.push('%'+q+'%','%'+q+'%'); }
    if(category){ where.push('category = ?'); params.push(category); }
    const whereSQL = where.length ? ('WHERE '+where.join(' AND ')) : '';
    const totalRow = await get('SELECT COUNT(*) as cnt FROM products '+whereSQL, params);
    const total = totalRow ? totalRow.cnt : 0;
    const items = await all('SELECT * FROM products '+whereSQL+' ORDER BY id DESC LIMIT ? OFFSET ?', params.concat([limit, offset]));
    res.json({items, total, page, pages: Math.ceil(total/limit)});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.get('/api/products/:id', async (req,res) => {
  try{
    const p = await get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if(!p) return res.status(404).json({error:'Not found'});
    res.json(p);
  }catch(e){ res.status(500).json({error:e.message}); }
});

// Admin create product
app.post('/api/admin/products', auth, adminOnly, upload.single('image'), async (req,res) => {
  try{
    const {title,description,price,stock,category,slug} = req.body;
    let image = '';
    if(req.file){
      const ext = path.extname(req.file.originalname) || '';
      const filename = req.file.filename + ext;
      fs.renameSync(req.file.path, path.join(UPLOAD_DIR, filename));
      image = '/uploads/' + filename;
    }
    const r = await run('INSERT INTO products (title,description,price,image,stock,category,slug) VALUES (?,?,?,?,?,?,?)',
      [title,description,parseFloat(price||0),image,parseInt(stock||0),category||'',slug||('p-'+uuidv4())]);
    res.json({id: r.lastID});
  }catch(e){ res.status(500).json({error:e.message}); }
});

// Admin update
app.put('/api/admin/products/:id', auth, adminOnly, upload.single('image'), async (req,res) => {
  try{
    const id = req.params.id;
    const p = await get('SELECT * FROM products WHERE id = ?', [id]);
    if(!p) return res.status(404).json({error:'Not found'});
    const {title,description,price,stock,category,slug} = req.body;
    let image = p.image;
    if(req.file){
      const ext = path.extname(req.file.originalname) || '';
      const filename = req.file.filename + ext;
      fs.renameSync(req.file.path, path.join(UPLOAD_DIR, filename));
      image = '/uploads/' + filename;
    }
    await run('UPDATE products SET title=?,description=?,price=?,image=?,stock=?,category=?,slug=? WHERE id=?',
      [title||p.title,description||p.description,parseFloat(price||p.price),image,parseInt(stock||p.stock),category||p.category,slug||p.slug,id]);
    res.json({ok:true});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.delete('/api/admin/products/:id', auth, adminOnly, async (req,res) => {
  try{ await run('DELETE FROM products WHERE id = ?', [req.params.id]); res.json({ok:true}); }catch(e){ res.status(500).json({error:e.message}); }
});

// Auth register/login/refresh/logout
app.post('/api/auth/register', async (req,res) => {
  try{
    const {name,email,password} = req.body;
    if(!email || !password) return res.status(400).json({error:'Email and password required'});
    const exists = await get('SELECT id FROM users WHERE email = ?', [email]);
    if(exists) return res.status(400).json({error:'Email already'});
    const hash = await bcrypt.hash(password, 10);
    const r = await run('INSERT INTO users (name,email,password,is_admin) VALUES (?,?,?,0)', [name||'', email, hash]);
    const id = r.lastID;
    const access = jwt.sign({id,email}, SECRET, {expiresIn:'15m'});
    const refresh = jwt.sign({id,email}, REFRESH_SECRET, {expiresIn:'30d'});
    await run('INSERT INTO refresh_tokens (user_id,token) VALUES (?,?)', [id, refresh]);
    res.json({id,email,access,refresh});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.post('/api/auth/login', async (req,res) => {
  try{
    const {email,password} = req.body;
    const user = await get('SELECT * FROM users WHERE email = ?', [email]);
    if(!user) return res.status(400).json({error:'Invalid credentials'});
    const ok = await bcrypt.compare(password, user.password);
    if(!ok) return res.status(400).json({error:'Invalid credentials'});
    const access = jwt.sign({id:user.id,email:user.email}, SECRET, {expiresIn:'15m'});
    const refresh = jwt.sign({id:user.id,email:user.email}, REFRESH_SECRET, {expiresIn:'30d'});
    await run('INSERT INTO refresh_tokens (user_id,token) VALUES (?,?)', [user.id, refresh]);
    res.json({id:user.id,email:user.email,access,refresh,is_admin:user.is_admin});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.post('/api/auth/refresh', async (req,res) => {
  try{
    const {refresh} = req.body;
    if(!refresh) return res.status(400).json({error:'Refresh token required'});
    let payload;
    try{ payload = jwt.verify(refresh, REFRESH_SECRET); } catch(e){ return res.status(401).json({error:'Invalid refresh token'}); }
    const found = await get('SELECT id FROM refresh_tokens WHERE token = ?', [refresh]);
    if(!found) return res.status(401).json({error:'Refresh token not found'});
    const access = jwt.sign({id:payload.id,email:payload.email}, SECRET, {expiresIn:'15m'});
    res.json({access});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.post('/api/auth/logout', auth, async (req,res) => {
  try{
    const {refresh} = req.body;
    if(refresh) await run('DELETE FROM refresh_tokens WHERE token = ?', [refresh]);
    res.json({ok:true});
  }catch(e){ res.status(500).json({error:e.message}); }
});

// Orders
app.post('/api/orders', auth, async (req,res) => {
  try{
    const {items,total,shipping,paymentIntentId} = req.body;
    if(!items || !Array.isArray(items) || items.length===0) return res.status(400).json({error:'Empty cart'});
    const created_at = new Date().toISOString();
    const r = await run('INSERT INTO orders (user_id,items_json,total,shipping,created_at,payment_intent_id) VALUES (?,?,?,?,?,?)',
      [req.user.id, JSON.stringify(items), total||0, shipping||'', created_at, paymentIntentId||'']);
    res.json({orderId: r.lastID, created_at});
  }catch(e){ res.status(500).json({error:e.message}); }
});

app.get('/api/orders', auth, async (req,res) => {
  try{
    const rows = await all('SELECT id,user_id,items_json,total,shipping,created_at FROM orders WHERE user_id = ?', [req.user.id]);
    res.json(rows.map(r=> ({...r, items: JSON.parse(r.items_json)})));
  }catch(e){ res.status(500).json({error:e.message}); }
});

// Stripe create payment intent (server-side)
app.post('/api/create-payment-intent', auth, async (req,res) => {
  try{
    const {amount,currency='usd'} = req.body;
    if(!stripe) return res.status(500).json({error:'Stripe not configured on server. Set STRIPE_SECRET.'});
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round((amount||0)*100),
      currency,
      metadata: {userId: req.user.id}
    });
    res.json({clientSecret: paymentIntent.client_secret, id: paymentIntent.id});
  }catch(e){ res.status(500).json({error:e.message}); }
});

// Serve frontend built assets if present
// Fallback to index.html for SPA
app.get('*', (req,res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if(fs.existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(404).send('Not found');
});

app.listen(PORT, () => console.log('Backend listening on', PORT));
