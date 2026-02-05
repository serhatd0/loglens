/**
 * LogLens - Modern Real-time Log Viewer
 * 
 * @author LogLens Team
 * @description
 * This module serves as the primary entry point for the LogLens CLI and Server.
 * It orchestrates strict file watching using Chokidar and broadcasts updates
 * via Socket.io to the React client.
 * 
 * Architecture:
 * - Express: Serves the static React build and handles API routing.
 * - Socket.io: Manages full-duplex communication for log streaming.
 * - Chokidar: efficient cross-platform file watching.
 * 
 * Usage:
 * loglens --file <path-to-log> --port <port-number>
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const chokidar = require('chokidar');
const { Command } = require('commander');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

// Initialize CLI parser
const program = new Command();

program
  .name('loglens')
  .description('LogLens - Professional Real-time Log Monitoring Interface')
  .version('1.0.0')
  .option('-f, --file <path>', 'Absolute or relative path to the log file to watch', 'app.log')
  .option('-p, --port <number>', 'Port to run the dashboard on', '3000')
  .parse(process.argv);

const options = program.opts();
const LOG_FILE = path.resolve(options.file);
const PORT = parseInt(options.port, 10);

/**
 * Validates and ensures the existence of the target log file.
 * Creates an empty file if it doesn't exist to prevent watcher errors.
 */
if (!fs.existsSync(LOG_FILE)) {
  console.log(`[LogLens] Target file not found at ${LOG_FILE}. Initializing empty log file...`);
  try {
    fs.writeFileSync(LOG_FILE, '');
  } catch (err) {
    console.error(`[LogLens] FATAL: Could not create log file. Permission denied?`);
    process.exit(1);
  }
}

// Express App Initialization
const app = express();

// Enable CORS for development flexibility (e.g. separate frontend server)
app.use(cors());

// Serve static files from React build
// Prio 1: Local 'public' folder (Global Install / Standalone)
// Prio 2: Monorepo sibling '../client/dist' (Dev environment)
let clientDistPath = path.join(__dirname, 'public');
if (!fs.existsSync(clientDistPath)) {
  clientDistPath = path.join(__dirname, '../client/dist');
}

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
} else {
  // Graceful degradation
  console.warn('[LogLens] Warning: Client build not found (checked ./public and ../client/dist).');
}

// HTTP & Socket Server Setup
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow connections from any origin (Dev server usually runs on 5173)
    methods: ["GET", "POST"]
  }
});

// State Management
let fileSize = fs.statSync(LOG_FILE).size;

console.log(`[LogLens] ----------------------------------------`);
console.log(`[LogLens] Target: ${LOG_FILE}`);
console.log(`[LogLens] Dashboard: http://localhost:${PORT}`);
console.log(`[LogLens] ----------------------------------------`);

/**
 * File Watcher Configuration
 * We use polling interval of 100ms for responsiveness vs CPU usage balance.
 */
const watcher = chokidar.watch(LOG_FILE, {
  persistent: true,
  interval: 100, // Check for changes every 100ms
  usePolling: true // More robust across network drives and VM shares
});

watcher.on('change', (filePath) => {
  const stat = fs.statSync(filePath);
  const newFileSize = stat.size;

  if (newFileSize > fileSize) {
    // Case 1: New content appended
    const stream = fs.createReadStream(filePath, {
      start: fileSize,
      end: newFileSize - 1, // Exclusive end logic adjustment
      encoding: 'utf8'
    });

    stream.on('data', (chunk) => {
      // Split chunk by newlines and filter empty lines to keep the stream clean
      const lines = chunk.split('\n').filter(line => line.length > 0);
      io.emit('log-update', lines);
    });

    stream.on('end', () => {
      fileSize = newFileSize;
    });

    stream.on('error', (err) => {
        console.error(`[LogLens] Error reading file stream: ${err.message}`);
    });

  } else if (newFileSize < fileSize) {
    // Case 2: Log rotation detected (file truncated)
    console.log('[LogLens] Log rotation detected. Resetting view.');
    fileSize = newFileSize;
    io.emit('log-reset', { message: 'Log file truncated/rotated' });
  }
});

/**
 * Socket.io Connection Handler
 * Manages client connections and initial state synchronization.
 */
io.on('connection', (socket) => {
  // Send initial buffer (tail -n 100)
  readLastLines(LOG_FILE, 100).then(lines => {
    socket.emit('init-logs', lines);
  });
});

/**
 * Reads the last N lines of a file efficiently.
 * Note: For extremely large files (GBs), a reverse-read stream would be preferred.
 * Current implementation reads full content which is acceptable for typical log files < 100MB.
 * 
 * @param {string} filePath 
 * @param {number} maxLines 
 * @returns {Promise<string[]>}
 */
async function readLastLines(filePath, maxLines) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => l.length > 0);
    return lines.slice(-maxLines);
  } catch (e) {
    console.error(`[LogLens] Error reading initial lines: ${e.message}`);
    return [];
  }
}

// SPA Fallback: Serve index.html for any unknown routes to support client-side routing
app.get('*', (req, res) => {
  if (fs.existsSync(path.join(clientDistPath, 'index.html'))) {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  } else {
    res.send('LogLens Server Running. Waiting for client build...');
  }
});

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`[LogLens] Server running at ${url}`);
  
  // Auto-open browser
  const startCommand = process.platform == 'darwin' ? 'open' : process.platform == 'win32' ? 'start' : 'xdg-open';
  require('child_process').exec(`${startCommand} ${url}`);
});
