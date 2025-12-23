const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
const PORT = 3000;

// Create videos directory if it doesn't exist
const videosDir = path.join(__dirname, 'videos');
if (!fs.existsSync(videosDir)) {
  fs.mkdirSync(videosDir);
}

// Configure multer for file uploads (150MB max)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, videosDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 1 * 1024 * 1024 * 1024 // 1GB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Serve static files
app.use(express.static('public'));
app.use('/videos', express.static(videosDir));

// API endpoint to get list of videos
app.get('/api/videos', (req, res) => {
  fs.readdir(videosDir, (err, files) => {
    if (err) {
      return res.status(500).json({ error: 'Could not read videos' });
    }

    const videos = files.map(file => ({
      id: file,
      name: file.substring(file.indexOf('-') + 1),
      url: `/videos/${file}`,
      size: fs.statSync(path.join(videosDir, file)).size
    }));

    res.json(videos);
  });
});

// API endpoint to upload video
app.post('/api/upload', upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  res.json({
    success: true,
    message: 'Video uploaded successfully',
    file: {
      id: req.file.filename,
      name: req.file.originalname,
      url: `/videos/${req.file.filename}`,
      size: req.file.size
    }
  });
});

// API endpoint to delete video
app.delete('/api/videos/:id', (req, res) => {
  const videoPath = path.join(videosDir, req.params.id);
  
  if (!fs.existsSync(videoPath)) {
    return res.status(404).json({ error: 'Video not found' });
  }

  fs.unlink(videoPath, (err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not delete video' });
    }
    res.json({ success: true, message: 'Video deleted successfully' });
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size exceeds 1GB limit' });
    }
  }
  res.status(500).json({ error: err.message || 'An error occurred' });
});

// Get local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

app.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log('\n═══════════════════════════════════════');
  console.log('🎥 VidShare Server is Running!');
  console.log('═══════════════════════════════════════');
  console.log(`📍 Local Access:       http://localhost:${PORT}`);
  console.log(`📍 Network Access:     http://${localIP}:${PORT}`);
  console.log('\n💡 To access on other devices:');
  console.log(`   Open: http://${localIP}:${PORT}`);
  console.log('═══════════════════════════════════════\n');
});
