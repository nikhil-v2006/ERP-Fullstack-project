require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

// Select route set based on DB mode
const useDatabase = process.env.USE_EXISTING_DB === "true";
if (useDatabase) {
  console.log("Using existing database routes");
  authRoutes = require("./routes/existingRoutes");
  studentRoutes = require("./routes/existingRoutes");
  facultyRoutes = require("./routes/existingRoutes");
  adminRoutes = require("./routes/existingRoutes");
  userRoutes = require("./routes/existingRoutes");
  uploadRoutes = require("./routes/existingRoutes");
  calendarRoutes = require("./routes/existingRoutes");
} else {
  console.log("Using demo routes (no database)");
  authRoutes = require("./routes/demoRoutes");
  studentRoutes = require("./routes/demoRoutes");
  facultyRoutes = require("./routes/demoRoutes");
  adminRoutes = require("./routes/demoRoutes");
  userRoutes = require("./routes/demoRoutes");
  uploadRoutes = require("./routes/demoRoutes");
  calendarRoutes = require("./routes/demoRoutes");
}

const path = require("path");
const { uploadDir } = require("./middleware/upload");

const { createServer } = require("http");
const { Server } = require("socket.io");

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Real-time Chat socket logic
io.on("connection", (socket) => {
  console.log("Chat user connected:", socket.id);
  
  socket.on("chatMessage", (msg) => {
    // Broadcast message to everyone else
    socket.broadcast.emit("chatMessage", msg);
  });
  
  socket.on("disconnect", () => {
    console.log("Chat user disconnected:", socket.id);
  });
});

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/api/health", (req, res) => {
  let mode = "demo";
  if (authRoutes === require("./routes/existingRoutes")) {
    mode = "existing-database";
  } else if (authRoutes === require("./routes/demoRoutes")) {
    mode = "demo";
  } else {
    mode = "production";
  }
  res.json({ status: "ok", timestamp: new Date().toISOString(), mode });
});

app.use("/api/auth", authRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/user", userRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/uploads", express.static(uploadDir));

// Serve Frontend Static Files for easy cloud access on any computer
app.use(express.static(path.join(__dirname, "../frontend")));
// Handle SPA routing (redirect all non-API 404s to index.html if needed)
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const port = process.env.PORT || 5000;
httpServer.listen(port, () => {
  let mode = "demo";
  if (authRoutes === require("./routes/existingRoutes")) {
    mode = "EXISTING DATABASE (exam_system)";
  } else if (authRoutes === require("./routes/demoRoutes")) {
    mode = "DEMO (no database)";
  } else {
    mode = "PRODUCTION";
  }
  console.log(`ERP API running on port ${port}`);
  console.log(`Mode: ${mode}`);
});
