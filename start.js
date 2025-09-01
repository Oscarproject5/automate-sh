const { spawn } = require('child_process');
const path = require('path');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m'
};

console.log(`${colors.bright}${colors.green}Starting Shopify Automation System...${colors.reset}\n`);

// Start backend
const backend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  shell: true,
  stdio: 'pipe',
  env: { ...process.env, PORT: '3001' }
});

backend.stdout.on('data', (data) => {
  process.stdout.write(`${colors.blue}[Backend]${colors.reset} ${data}`);
});

backend.stderr.on('data', (data) => {
  process.stderr.write(`${colors.red}[Backend Error]${colors.reset} ${data}`);
});

// Start frontend
const frontend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'dashboard'),
  shell: true,
  stdio: 'pipe'
});

frontend.stdout.on('data', (data) => {
  process.stdout.write(`${colors.green}[Frontend]${colors.reset} ${data}`);
});

frontend.stderr.on('data', (data) => {
  process.stderr.write(`${colors.red}[Frontend Error]${colors.reset} ${data}`);
});

// Handle exit
process.on('SIGINT', () => {
  console.log(`\n${colors.yellow}Shutting down services...${colors.reset}`);
  backend.kill();
  frontend.kill();
  process.exit();
});

backend.on('exit', (code) => {
  console.log(`${colors.yellow}Backend exited with code ${code}${colors.reset}`);
  frontend.kill();
  process.exit(code);
});

frontend.on('exit', (code) => {
  console.log(`${colors.yellow}Frontend exited with code ${code}${colors.reset}`);
  backend.kill();
  process.exit(code);
});

console.log(`${colors.bright}Services starting...${colors.reset}`);
console.log(`${colors.blue}Backend:${colors.reset} http://localhost:3001`);
console.log(`${colors.green}Frontend:${colors.reset} http://localhost:3000\n`);