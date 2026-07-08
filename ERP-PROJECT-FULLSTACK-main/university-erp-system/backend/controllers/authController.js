const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const speakeasy = require("speakeasy");
const qrcode = require("qrcode");
const pool = require("../config/database");

function signToken(payload, expiresIn) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || "1d"
  });
}

function parseExpiry(value, fallbackDays) {
  if (!value) return fallbackDays * 24 * 60 * 60 * 1000;
  const match = String(value).match(/^(\d+)([smhd])$/);
  if (!match) return fallbackDays * 24 * 60 * 60 * 1000;
  const qty = Number(match[1]);
  const unit = match[2];
  const unitMap = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return qty * unitMap[unit];
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function issueRefreshToken(userId, req) {
  const token = crypto.randomBytes(40).toString("hex");
  const tokenHash = hashToken(token);
  const ttl = parseExpiry(process.env.JWT_REFRESH_EXPIRES_IN, 7);
  const expiresAt = new Date(Date.now() + ttl);

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      tokenHash,
      expiresAt,
      req.headers["user-agent"] || null,
      req.ip || null
    ]
  );
  return { token, expires_at: expiresAt };
}

async function login(req, res) {
  const { login_id, password, role } = req.body;

  if (!login_id || !password || !role) {
    return res.status(400).json({ message: "login_id, password, and role are required" });
  }

  const [rows] = await pool.query(
    "SELECT id, login_id, password_hash, role, is_active, mfa_enabled FROM users WHERE login_id = ? AND role = ?",
    [login_id, role]
  );
  const user = rows[0];

  if (!user || user.is_active !== 1) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  if (user.mfa_enabled === 1) {
    const mfaToken = signToken(
      { id: user.id, role: user.role, login_id: user.login_id, mfa_pending: true },
      "10m"
    );
    return res.json({ mfa_required: true, mfa_token: mfaToken, role: user.role });
  }

  const token = signToken({ id: user.id, role: user.role, login_id: user.login_id });
  const refresh = await issueRefreshToken(user.id, req);
  return res.json({ token, refresh_token: refresh.token, role: user.role });
}

async function register(req, res) {
  const { login_id, password, role, email } = req.body;

  if (!login_id || !password || !role || !email) {
    return res.status(400).json({ message: "login_id, password, role, and email are required" });
  }

  const hashed = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.query(
      "INSERT INTO users (login_id, password_hash, role, email) VALUES (?, ?, ?, ?)",
      [login_id, hashed, role, email]
    );
    return res.status(201).json({ user_id: result.insertId });
  } catch (err) {
    return res.status(400).json({ message: "Unable to create user", error: err.code });
  }
}

async function refresh(req, res) {
  const { refresh_token } = req.body;
  if (!refresh_token) {
    return res.status(400).json({ message: "refresh_token required" });
  }
  const tokenHash = hashToken(refresh_token);
  const [rows] = await pool.query(
    `SELECT id, user_id, expires_at, revoked_at
     FROM refresh_tokens
     WHERE token_hash = ?`,
    [tokenHash]
  );
  const record = rows[0];
  if (!record || record.revoked_at || new Date(record.expires_at) < new Date()) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }

  await pool.query("UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ?", [record.id]);
  const [[userRow]] = await pool.query(
    "SELECT id, role, login_id FROM users WHERE id = ?",
    [record.user_id]
  );
  const accessToken = signToken({
    id: userRow.id,
    role: userRow.role,
    login_id: userRow.login_id
  });
  const refresh = await issueRefreshToken(record.user_id, req);
  return res.json({ token: accessToken, refresh_token: refresh.token });
}

async function logout(req, res) {
  const { refresh_token } = req.body;
  if (refresh_token) {
    const tokenHash = hashToken(refresh_token);
    await pool.query(
      "UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ?",
      [tokenHash]
    );
  }
  return res.json({ message: "Logged out" });
}

async function setupMfa(req, res) {
  const issuer = process.env.MFA_ISSUER || "University ERP";
  const secret = speakeasy.generateSecret({
    name: `${issuer} (${req.user.login_id})`
  });
  await pool.query(
    `INSERT INTO user_mfa (user_id, secret, enabled)
     VALUES (?, ?, 0)
     ON DUPLICATE KEY UPDATE secret = VALUES(secret), enabled = 0`,
    [req.user.id, secret.base32]
  );
  const qr = await qrcode.toDataURL(secret.otpauth_url);
  return res.json({ secret: secret.base32, otpauth_url: secret.otpauth_url, qr_data_url: qr });
}

async function enableMfa(req, res) {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ message: "code required" });
  }
  const [[row]] = await pool.query("SELECT secret FROM user_mfa WHERE user_id = ?", [req.user.id]);
  if (!row) {
    return res.status(404).json({ message: "MFA not setup" });
  }
  const verified = speakeasy.totp.verify({
    secret: row.secret,
    encoding: "base32",
    token: code,
    window: 1
  });
  if (!verified) {
    return res.status(401).json({ message: "Invalid MFA code" });
  }
  await pool.query("UPDATE user_mfa SET enabled = 1 WHERE user_id = ?", [req.user.id]);
  await pool.query("UPDATE users SET mfa_enabled = 1 WHERE id = ?", [req.user.id]);
  return res.json({ message: "MFA enabled" });
}

async function verifyMfaLogin(req, res) {
  const { mfa_token, code } = req.body;
  if (!mfa_token || !code) {
    return res.status(400).json({ message: "mfa_token and code required" });
  }
  let decoded;
  try {
    decoded = jwt.verify(mfa_token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid MFA token" });
  }
  if (!decoded.mfa_pending) {
    return res.status(401).json({ message: "MFA token invalid" });
  }

  const [[row]] = await pool.query(
    "SELECT secret FROM user_mfa WHERE user_id = ? AND enabled = 1",
    [decoded.id]
  );
  if (!row) {
    return res.status(404).json({ message: "MFA not enabled" });
  }
  const verified = speakeasy.totp.verify({
    secret: row.secret,
    encoding: "base32",
    token: code,
    window: 1
  });
  if (!verified) {
    return res.status(401).json({ message: "Invalid MFA code" });
  }
  const token = signToken({ id: decoded.id, role: decoded.role, login_id: decoded.login_id });
  const refresh = await issueRefreshToken(decoded.id, req);
  return res.json({ token, refresh_token: refresh.token, role: decoded.role });
}

async function disableMfa(req, res) {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ message: "code required" });
  }
  const [[row]] = await pool.query("SELECT secret FROM user_mfa WHERE user_id = ?", [req.user.id]);
  if (!row) {
    return res.status(404).json({ message: "MFA not setup" });
  }
  const verified = speakeasy.totp.verify({
    secret: row.secret,
    encoding: "base32",
    token: code,
    window: 1
  });
  if (!verified) {
    return res.status(401).json({ message: "Invalid MFA code" });
  }
  await pool.query("UPDATE user_mfa SET enabled = 0 WHERE user_id = ?", [req.user.id]);
  await pool.query("UPDATE users SET mfa_enabled = 0 WHERE id = ?", [req.user.id]);
  return res.json({ message: "MFA disabled" });
}

module.exports = {
  login,
  register,
  refresh,
  logout,
  setupMfa,
  enableMfa,
  verifyMfaLogin,
  disableMfa
};
