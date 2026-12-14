const fs = require('fs');
const path = require('path');
const pages = ['index.html', 'guest.html'];
const failures = [];
const read = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const index = read('index.html');
const guest = read('guest.html');
for (const file of pages) {
  const html = read(file);
  if (html.includes('/tokensandcoffee/')) failures.push(`${file}: Found legacy /tokensandcoffee/ path`);
  if (/[—]/.test(html)) failures.push(`${file}: Found em dash`);
  if (html.includes('mailto:') || html.includes('neil@')) failures.push(`${file}: Found public email exposure`);
  for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"#?]+)[^"]*"/g)) {
    const p = path.join(__dirname, '..', 'public', m[1]);
    if (!fs.existsSync(p)) failures.push(`${file}: Missing asset ${m[1]}`);
  }
}
if (!index.includes('href="https://x.com/tokensandcoffee" target="_blank" rel="noopener">Join the community</a>')) failures.push('Primary Join the community CTA does not link to X');
if (index.includes('id="shows"')) failures.push('Shows section still exists');
if (index.includes('id="topics"')) failures.push('Topics section still exists');
if (index.includes('id="host"')) failures.push('Host section still exists');
if (index.includes('id="community"')) failures.push('Community section still exists');
if (!index.includes('/api/latest-youtube')) failures.push('Missing self-updating YouTube API hook');
if (!index.includes('href="/guest"')) failures.push('Missing dedicated guest page link');
if (!guest.includes('action="/api/guest-pitch"')) failures.push('Guest form does not post to /api/guest-pitch');
if (!guest.includes('name="company_site"')) failures.push('Guest page is missing honeypot field');
if (!guest.includes('Guests are not charged')) failures.push('Guest page does not clarify free guest appearance');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Tokens & Coffee verify passed');
