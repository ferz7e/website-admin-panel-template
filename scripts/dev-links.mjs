const links = [
  ['Frontend Vite', 'http://localhost:5173'],
  ['Backend Nest', 'http://localhost:8787'],
  ['API Health', 'http://localhost:8787/api/health'],
];

const shouldDelay = process.argv.includes('--delay');
const delayMs = shouldDelay ? 2500 : 0;

setTimeout(() => {
  console.log('\nDevelopment links:\n');

  for (const [label, url] of links) {
    console.log(`  ${label.padEnd(14)} ${url}`);
  }

  console.log('');
}, delayMs);

if (shouldDelay) {
  setInterval(() => undefined, 60_000);
}
