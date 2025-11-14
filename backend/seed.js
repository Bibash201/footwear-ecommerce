const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname,'db.sqlite'));
db.serialize(()=>{
  db.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, password TEXT, is_admin INTEGER DEFAULT 0)');
  db.run('CREATE TABLE IF NOT EXISTS refresh_tokens (id INTEGER PRIMARY KEY, user_id INTEGER, token TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, title TEXT, description TEXT, price REAL, image TEXT, stock INTEGER, slug TEXT, category TEXT)');
  db.run('CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER, items_json TEXT, total REAL, shipping TEXT, created_at TEXT, payment_intent_id TEXT)');
  const adminPass = bcrypt.hashSync('adminpass',10);
  db.run('INSERT OR IGNORE INTO users (id,name,email,password,is_admin) VALUES (1,?,?,?,1)', ['Admin','admin@example.com', adminPass]);
  const p = db.prepare('INSERT INTO products (title,description,price,image,stock,slug,category) VALUES (?,?,?,?,?,?,?)');
  p.run(['Classic White Sneaker','Comfortable everyday sneaker',49.99,'/uploads/sample1.jpg',50,'classic-white-sneaker','sneakers']);
  p.run(['Black Running Shoe','Lightweight running shoe',79.99,'/uploads/sample2.jpg',30,'black-running-shoe','running']);
  p.finalize();
  console.log('Seed complete');
  db.close();
});
