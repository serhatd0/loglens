const fs = require('fs');
const path = require('path');

// Hedef dosya: Varsayılan olarak server'ın baktığı app.log
const LOG_FILE = path.join(__dirname, 'app.log');

const TYPES = ['INFO', 'WARN', 'ERROR', 'SUCCESS', 'DEBUG'];
const MESSAGES = [
  'User logged in successfully',
  'Database connection timeout',
  'Payment processed for Order #12345',
  'Cache miss for key: user_profile_88',
  'API request failed: 500 Internal Server Error',
  'New comment added to post #99',
  'Cron job started: daily_cleanup',
  'File upload completed: profile.jpg',
  'Invalid password attempt for user admin',
  'Server started on port 3000'
];

console.log(`Log Simulator started using file: ${LOG_FILE}`);
console.log('Press Ctrl+C to stop...');

setInterval(() => {
  const type = TYPES[Math.floor(Math.random() * TYPES.length)];
  const message = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  const timestamp = new Date().toISOString();
  
  const logLine = `[${timestamp}] [${type}] ${message}\n`;
  
  fs.appendFileSync(LOG_FILE, logLine);
  process.stdout.write('.'); // Feedback
}, 5000); // Her 1 saniyede bir log atar
