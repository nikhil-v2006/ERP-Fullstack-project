const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname);

const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

files.forEach(file => {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  if (!content.includes('chat.css')) {
    content = content.replace('</head>', '  <link rel="stylesheet" href="css/chat.css" />\n  </head>');
    changed = true;
  }

  if (!content.includes('socket.io.js')) {
    content = content.replace('</body>', '  <script src="https://cdn.socket.io/4.7.5/socket.io.js"></script>\n    <script src="js/chat.js"></script>\n  </body>');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, content);
  }
});

console.log('Appended Chat scripts to HTML files');
