const express = require('express');
const path = require('path');
const { createServer } = require('http');
const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the current directory
app.use(express.static(path.join(__dirname)));

// Catch all handler: send back index.html for any route
app.get('/*path', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const server = createServer(app);
server.listen(PORT, () => {
  console.log(`Frontend server running on http://localhost:${PORT}`);
});