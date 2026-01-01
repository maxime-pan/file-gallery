const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const SECRET_KEY = 'super_secret_key_change_in_prod';
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const PUBLIC_DIR = path.join(UPLOADS_DIR, 'public');

// Ensure directories exist
fs.ensureDirSync(PUBLIC_DIR);

app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Authentication Middleware
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied' });

  try {
    const verified = jwt.verify(token, SECRET_KEY);
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// --- Auth Routes ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'Admin@123') {
    const token = jwt.sign({ role: 'admin' }, SECRET_KEY, { expiresIn: '2h' });
    res.json({ token });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

// --- Category Routes ---
app.get('/api/categories', async (req, res) => {
  try {
    const allItems = await fs.readdir(UPLOADS_DIR);
    const categories = [];
    
    for (const item of allItems) {
      const itemPath = path.join(UPLOADS_DIR, item);
      const stat = await fs.stat(itemPath);
      if (stat.isDirectory()) {
        // Filter "public" if not admin? 
        // The user requirement says "public folder can only be seen and modify by admin user".
        // But for anonymous users, we should hide it.
        // We'll pass a query param 'admin=true' or check token if provided, 
        // but easier to let frontend handle visibility or return a flag.
        // Let's check header for token to filter server-side for security.
        
        const token = req.headers['authorization']?.split(' ')[1];
        let isAdmin = false;
        if (token) {
             try { jwt.verify(token, SECRET_KEY); isAdmin = true; } catch(e) {}
        }

        if (item === 'public' && !isAdmin) {
            continue;
        }
        categories.push(item);
      }
    }
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/categories', verifyToken, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  // Sanitize
  const safeName = path.basename(name); 
  const categoryPath = path.join(UPLOADS_DIR, safeName);
  
  try {
    if (await fs.pathExists(categoryPath)) {
      return res.status(400).json({ error: 'Category already exists' });
    }
    await fs.ensureDir(categoryPath);
    res.json({ success: true, name: safeName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categories/:name', verifyToken, async (req, res) => {
  const { name } = req.params;
  const safeName = path.basename(name);
  if (safeName === 'public') return res.status(403).json({ error: 'Cannot delete public folder' });
  
  const categoryPath = path.join(UPLOADS_DIR, safeName);
  try {
    await fs.remove(categoryPath);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- File Routes ---
app.get('/api/files/:category', async (req, res) => {
  const { category } = req.params;
  const safeCategory = path.basename(category);
  
  // Security check for public folder
  if (safeCategory === 'public') {
      const token = req.headers['authorization']?.split(' ')[1];
      try {
        jwt.verify(token, SECRET_KEY);
      } catch (e) {
        return res.status(403).json({ error: 'Access denied to public folder' });
      }
  }

  const categoryPath = path.join(UPLOADS_DIR, safeCategory);
  
  try {
    if (!await fs.pathExists(categoryPath)) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    const files = await fs.readdir(categoryPath);
    const fileList = [];
    
    for (const file of files) {
      const filePath = path.join(categoryPath, file);
      const stat = await fs.stat(filePath);
      if (stat.isFile()) {
        fileList.push({
          name: file,
          size: stat.size,
          mtime: stat.mtime,
          url: `/uploads/${safeCategory}/${file}`
        });
      }
    }
    res.json(fileList);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload Middleware
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // If public upload (no auth), force 'public'
    // If auth, allow 'category' in body
    const token = req.headers['authorization']?.split(' ')[1];
    let isAdmin = false;
    if (token) {
        try { jwt.verify(token, SECRET_KEY); isAdmin = true; } catch(e) {}
    }

    let category = 'public';
    if (isAdmin && req.body.category) {
        category = path.basename(req.body.category);
    }
    
    // For anonymous, if they try to send category, ignore it and put in public
    // User request: "anonymous visitor can upload the file to the public folder"
    if (!isAdmin) {
        category = 'public';
    }

    const dir = path.join(UPLOADS_DIR, category);
    fs.ensureDirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ success: true, file: req.file });
});

app.delete('/api/files/:category/:filename', verifyToken, async (req, res) => {
  const { category, filename } = req.params;
  const filePath = path.join(UPLOADS_DIR, path.basename(category), path.basename(filename));
  
  try {
    await fs.remove(filePath);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/files/move', verifyToken, async (req, res) => {
  const { filename, currentCategory, targetCategory } = req.body;
  if (!filename || !currentCategory || !targetCategory) {
      return res.status(400).json({ error: 'Missing parameters' });
  }

  const oldPath = path.join(UPLOADS_DIR, path.basename(currentCategory), path.basename(filename));
  const newPath = path.join(UPLOADS_DIR, path.basename(targetCategory), path.basename(filename));

  try {
    if (!await fs.pathExists(oldPath)) return res.status(404).json({ error: 'File not found' });
    await fs.move(oldPath, newPath);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
