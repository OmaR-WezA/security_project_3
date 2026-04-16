const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, "../public")));

// Database path
const dbPath = path.join(__dirname, "../database.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Database connection error:", err.message);
  } else {
    console.log("Connected to SQLite database");
  }
});

// Create tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender TEXT NOT NULL,
      receiver TEXT NOT NULL,
      message TEXT NOT NULL
    )
  `);
});

// Home route
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({ success: true, message: "Server is running" });
});

// Register
app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields"
      });
    }

    const cleanUser = username.trim();
    const cleanPass = password.trim();

    if (cleanUser.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Username must be at least 3 characters"
      });
    }

    if (cleanPass.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    const hash = await bcrypt.hash(cleanPass, 10);

    db.run(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [cleanUser, hash],
      function (err) {
        if (err) {
          if (err.message.includes("UNIQUE")) {
            return res.status(409).json({
              success: false,
              message: "Username already exists"
            });
          }

          console.error("Register error:", err.message);
          return res.status(500).json({
            success: false,
            message: "Register failed"
          });
        }

        return res.status(201).json({
          success: true,
          message: "Registered successfully"
        });
      }
    );
  } catch (error) {
    console.error("Register catch error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Register failed"
    });
  }
});

// Login
app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Please fill all fields"
    });
  }

  const cleanUser = username.trim();
  const cleanPass = password.trim();

  db.get(
    "SELECT * FROM users WHERE username = ?",
    [cleanUser],
    async (err, user) => {
      if (err) {
        console.error("Login db error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Database error"
        });
      }

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }

      try {
        const match = await bcrypt.compare(cleanPass, user.password);

        if (!match) {
          return res.status(401).json({
            success: false,
            message: "Wrong password"
          });
        }

        return res.status(200).json({
          success: true,
          message: "Login success"
        });
      } catch (compareError) {
        console.error("Bcrypt compare error:", compareError.message);
        return res.status(500).json({
          success: false,
          message: "Login failed"
        });
      }
    }
  );
});

// Send message
app.post("/api/send", (req, res) => {
  const { from, to, message } = req.body;

  if (!from || !to || !message) {
    return res.status(400).json({
      success: false,
      message: "Please fill all fields"
    });
  }

  const cleanFrom = from.trim();
  const cleanTo = to.trim();
  const cleanMessage = message.trim();

  if (!cleanMessage) {
    return res.status(400).json({
      success: false,
      message: "Message cannot be empty"
    });
  }

  db.get(
    "SELECT * FROM users WHERE username = ?",
    [cleanTo],
    (err, user) => {
      if (err) {
        console.error("Receiver lookup error:", err.message);
        return res.status(500).json({
          success: false,
          message: "Database error"
        });
      }

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Receiver not found"
        });
      }

      db.run(
        "INSERT INTO messages (sender, receiver, message) VALUES (?, ?, ?)",
        [cleanFrom, cleanTo, cleanMessage],
        function (err) {
          if (err) {
            console.error("Send message error:", err.message);
            return res.status(500).json({
              success: false,
              message: "Send failed"
            });
          }

          return res.status(201).json({
            success: true,
            message: "Message sent successfully"
          });
        }
      );
    }
  );
});

// Inbox
app.get("/api/inbox/:username", (req, res) => {
  const username = req.params.username.trim();

  db.all(
    "SELECT sender, message FROM messages WHERE receiver = ? ORDER BY id DESC",
    [username],
    (err, rows) => {
      if (err) {
        console.error("Inbox error:", err.message);
        return res.status(500).json([]);
      }

      return res.status(200).json(rows || []);
    }
  );
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});