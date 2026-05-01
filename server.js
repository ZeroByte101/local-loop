const express = require('express');
const path = require('path');
const cors = require('cors');
const fs = require('fs');

let Database;
try {
  Database = require('better-sqlite3');
} catch (err) {
  console.warn('better-sqlite3 not available — will fall back to JSON file persistence');
}

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

let usingSqlite = false;
let db;
const dataFile = path.join(__dirname, 'data.json');

if (Database) {
  try {
    usingSqlite = true;
    const dbPath = path.join(__dirname, 'data.sqlite');
    db = new Database(dbPath);
    db.prepare(
      `CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        date TEXT NOT NULL,
        category TEXT,
        description TEXT,
        lat REAL,
        lon REAL
      )`
    ).run();

    const count = db.prepare('SELECT COUNT(*) as c FROM events').get();
    if (count.c === 0) {
      const insert = db.prepare('INSERT INTO events (title,date,category,description,lat,lon) VALUES (?,?,?,?,?,?)');
      insert.run('Community Garage Sale', '2026-05-08', 'Events', 'Neighborhood garage sale on Main St.', 40.7128, -74.0060);
      insert.run('Study Group — Linear Algebra', '2026-05-03', 'Study', 'Weekly study meetup at the library.', 40.7138, -74.0050);
    }
  } catch (err) {
    console.warn('SQLite initialization failed — falling back to JSON file. Error:', err.message);
    usingSqlite = false;
  }
}

// JSON file fallback
if (!usingSqlite) {
  if (!fs.existsSync(dataFile)) {
    const initial = {
      events: [
        { id: 1, title: 'Community Garage Sale', date: '2026-05-08', category: 'Events', description: 'Neighborhood garage sale on Main St.', lat: 40.7128, lon: -74.0060 },
        { id: 2, title: 'Study Group — Linear Algebra', date: '2026-05-03', category: 'Study', description: 'Weekly study meetup at the library.', lat: 40.7138, lon: -74.0050 }
      ],
      nextId: 3
    };
    fs.writeFileSync(dataFile, JSON.stringify(initial, null, 2));
  }
}

function readJsonData(){
  const raw = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(raw);
}

function writeJsonData(obj){
  fs.writeFileSync(dataFile, JSON.stringify(obj, null, 2));
}

// API: list events
app.get('/api/events', (req, res) => {
  if (usingSqlite) {
    const rows = db.prepare('SELECT * FROM events').all();
    res.json(rows);
  } else {
    const data = readJsonData();
    res.json(data.events);
  }
});

// API: create event
app.post('/api/events', (req, res) => {
  const { title, date, category, description, lat, lon } = req.body;
  if (!title || !date) {
    return res.status(400).json({ error: 'title and date are required' });
  }
  if (usingSqlite) {
    try {
      const insert = db.prepare('INSERT INTO events (title,date,category,description,lat,lon) VALUES (?,?,?,?,?,?)');
      const info = insert.run(title, date, category || 'General', description || '', lat || null, lon || null);
      const event = db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid);
      res.status(201).json(event);
    } catch (err) {
      res.status(500).json({ error: 'DB error' });
    }
  } else {
    const data = readJsonData();
    const id = data.nextId++;
    const ev = { id, title, date, category: category || 'General', description: description || '', lat: lat || null, lon: lon || null };
    data.events.push(ev);
    writeJsonData(data);
    res.status(201).json(ev);
  }
});

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Local Loop server running on http://localhost:${PORT}`);
});
