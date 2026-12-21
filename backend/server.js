require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const SECRET_KEY = process.env.JWT_SECRET;
if (!SECRET_KEY) {
    console.error("FATAL ERROR: JWT_SECRET is not defined in .env");
    process.exit(1);
}

const isSslEnabled = process.env.DB_SSL === "true";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(isSslEnabled
    ? { ssl: { rejectUnauthorized: false } }
    : { allowPublicKeyRetrieval: true }),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
    return res.status(401).json({ message: "Access denied. Token missing." });
  }

  jwt.verify(token, SECRET_KEY, (err, decodedUser) => {
    if (err) {
      console.log("JWT ERROR:", err.message);
      return res.status(403).json({ message: "Invalid or expired token." });
    }
    req.user = decodedUser;
    next();
  });

};

const tickets = [{
        id: "1",
        title: "Solo",
        price: 240,
        duration: "2 hours",
        description1: "One-on-one coaching with a pro trainer.",
        description2: "Duration: 2 hours",
        description3: "Access to unique dive locations",
    },
    {
        id: "2",
        title: "Group",
        price: 399,
        duration: "4 hours",
        description1: "Small group dives (8-10 people). Fun team atmosphere.",
        description2: "Duration: 4 hours",
        description3: "Access to unique dive locations",
    },
    {
        id: "3",
        title: "Cruise",
        price: 590,
        duration: "2 days",
        description1: "Large-scale dive expedition. Includes transfer.",
        description2: "Duration: 2 days",
        description3: "Access to unique dive locations",
    },
];

app.get("/api/tickets", (req, res) => {
    res.json(tickets);
});

app.get("/api/bookings", authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, title, price, email AS userEmail, created_at AS createdAt
       FROM bookings
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id],
    );
    res.json(rows);
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    res
      .status(500)
      .json({ message: "Database error while fetching bookings." });
  }
});

app.post("/api/bookings", authenticateToken, async (req, res) => {
  const { title, price } = req.body;

  if (!title || price === undefined) {
    return res
      .status(400)
      .json({ message: "Tour title and price are required." });
  }

  try {
    const [result] = await pool.execute(
      `INSERT INTO bookings (user_id, email, title, price)
       VALUES (?, ?, ?, ?)`,
      [req.user.id, req.user.email, title, price],
    );

    const newBooking = {
      id: result.insertId,
      title,
      price,
      userEmail: req.user.email,
      createdAt: new Date().toISOString(),
    };

    res.status(201).json(newBooking);
  } catch (error) {
    console.error("POST /api/bookings error:", error);
    res.status(500).json({ message: "Database error while creating booking." });
  }
});

app.post("/api/auth/register", async(req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res
            .status(400)
            .json({ message: "Please enter your email and password" });
    }

    if (password.length < 6) {
        return res
            .status(400)
            .json({ message: "Password must be at least 6 characters long" });
    }

  try {
    const [existingUsers] = await pool.execute(
      "SELECT id FROM users WHERE email = ?",
      [email],
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        message: "User with this email already exists. Please Log in.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      "INSERT INTO users (email, password) VALUES (?, ?)",
      [email, hashedPassword],
    );

    const token = jwt.sign({ id: result.insertId, email }, SECRET_KEY, {
      expiresIn: "1h",
    });

    res.status(201).json({ token, email });
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    res.status(500).json({ message: "Database error during registration." });
  }
});

app.post("/api/auth/login", async(req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res
            .status(400)
            .json({ message: "Please enter your email and password" });
    }

  try {
    const [rows] = await pool.execute(
      "SELECT id, email, password, name, phone, avatar FROM users WHERE email = ?",
      [email],
    );

    const user = rows[0];
    const isPasswordValid = user
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!user || !isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password. Try Sign up if you are new.",
      });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, {
      expiresIn: "1h",
    });

    res.json({
      token,
      email: user.email,
      name: user.name || user.email.split("@")[0],
      phone: user.phone || "+380 00 000 00 00",
      avatar: user.avatar || null,
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    res.status(500).json({ message: "Database error during login." });
  }
});

app.post("/api/call", async(req, res) => {
    const { name, phone } = req.body;

    if (!phone || !phone.trim()) {
        return res
            .status(400)
            .json({ success: false, message: "Phone number is required" });
    }

    const botToken = process.env.BOT_TOKEN;
    const chatId = process.env.CHAT_ID;
    const message = `🌊 New call request (DEEP DIVE)!\n👤 Name: ${
    name?.trim() || "Not specified"
  }\n📞 Phone: ${phone.trim()}`;

    try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: chatId,
                text: message,
            }),
        });
        res.status(200).json({ success: true, message: "Application sent!" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Sending error" });
    }
});

app.put("/api/users/profile", authenticateToken, async (req, res) => {
  const { email, phone, name, avatar } = req.body;

  if (!email || !email.trim()) {
    return res.status(400).json({ message: "Email is required." });
  }

  try {
    const [existing] = await pool.execute(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [email.trim(), req.user.id],
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: "This email is already taken." });
    }

    await pool.execute(
      `UPDATE users 
       SET email = ?, phone = COALESCE(?, phone), name = COALESCE(?, name), avatar = COALESCE(?, avatar)
       WHERE id = ?`,
      [email.trim(), phone || null, name || null, avatar || null, req.user.id],
    );

    await pool.execute("UPDATE bookings SET email = ? WHERE user_id = ?", [
      email.trim(),
      req.user.id,
    ]);

    const newToken = jwt.sign(
      { id: req.user.id, email: email.trim() },
      SECRET_KEY,
      { expiresIn: "1h" },
    );

    res.json({
      token: newToken,
      email: email.trim(),
      phone,
      name,
      avatar: avatar || null,
    });
  } catch (error) {
    console.error("PUT /api/users/profile error:", error);
    res.status(500).json({ message: "Database error while updating profile." });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, async () => {
  try {
    await pool.query("SELECT 1");
    try {
      await pool.query("ALTER TABLE users ADD COLUMN name VARCHAR(100) NULL");
    } catch (e) {}
    try {
      await pool.query("ALTER TABLE users ADD COLUMN phone VARCHAR(50) NULL");
    } catch (e) {}
    try {
      await pool.query("ALTER TABLE users ADD COLUMN avatar LONGTEXT NULL");
    } catch (e) {}
    console.log(
      `Backend successfully launched on http://localhost:${PORT} (Connected to MySQL)`,
    );
  } catch (error) {
    console.error("Failed to connect to MySQL:", error.message);
  }
});
