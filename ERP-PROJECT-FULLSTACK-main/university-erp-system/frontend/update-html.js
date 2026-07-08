const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname);

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

files.forEach(file => {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (!content.includes('manifest.json')) {
    content = content.replace('</head>', '  <link rel="manifest" href="manifest.json" />\n    <meta name="theme-color" content="#dc2626" />\n    <link rel="apple-touch-icon" href="icons/icon.svg" />\n  </head>');
    fs.writeFileSync(filePath, content);
  }
});

console.log('Updated ' + files.length + ' HTML files with PWA manifest headers.');
