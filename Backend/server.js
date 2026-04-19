const express = require("express");
const cors = require("cors");
const client = require("./database");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors());
app.use(express.json());


// EMAIL CONFIG (APP PASSWORD)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "jadenglow1@gmail.com",
    pass: "kkcd bfrl isco tvjo" // your app password
  }
});


// SESSION STORE
const sessions = {};

// --------------- ELECTION STATE ------------------------
let electionStarted = false;


// -------------- SECURITY SETTINGS -------------------
const OTP_EXPIRY_TIME = 5 * 60 * 1000;
const MAX_OTP_REQUESTS = 3;
const MAX_ATTEMPTS = 5;
const LOCK_TIME = 10 * 60 * 1000;


// --------------- ADMIN LOGIN ------------------

app.post("/admin-login", (req, res) => {
  const { username, password } = req.body;

  if (username === "admin" && password === "admin123") {
    return res.json({ status: "success" });
  }

  return res.json({ status: "invalid" });
});


// -------------- START ELECTION ----------------
app.post("/start-election", (req, res) => {
  electionStarted = true;
  console.log("Election STARTED");
  res.json({ status: "started" });
});


// ------------- STOP ELECTION -------------------
app.post("/stop-election", (req, res) => {
  electionStarted = false;
  console.log("Election STOPPED");
  res.json({ status: "stopped" });
});


// ----------- GET STATUS -----------------
app.get("/election-status", (req, res) => {
  res.json({ active: electionStarted });
});


// ------- REGISTER VOTER -----------------
app.post("/register", async (req, res) => {
  try {
    const { name, voter_id, email, dob } = req.body;

    if (!name || !voter_id || !email || !dob) {
      return res.json({ status: "missing_fields" });
    }

// ---------- CHECK IF VOTER EXISTS --------------
    const check = await client.query(
      "SELECT * FROM voters WHERE voter_id=$1",
      [voter_id]
    );

    if (check.rows.length === 0) {
      return res.json({ status: "invalid_voter" });
    }

// --------------- CHECK IF ALREADY REGISTERED --------------
    if (check.rows[0].registered === true) {
      return res.json({ status: "already_registered" }); // ✅ FIX
    }

// ----------- Register ----------------
    await client.query(
      `UPDATE voters
       SET name=$1, email=$2, dob=$3,
           registered=true, has_voted=false
       WHERE voter_id=$4`,
      [name, email, dob, voter_id]
    );

    return res.json({ status: "success" });

  } catch (err) {
    console.error(err);
    return res.json({ status: "error" });
  }
});


// -------------- CHECK VOTER -------------------------
app.post("/check-voter", async (req, res) => {
  try {
    const { voter_id, name, email, dob} = req.body;

    if (!voter_id || !name || !email || !dob) {
      return res.json({ status: "missing_fields" });
    }

const now = new Date();

    const start = new Date();
    start.setHours(13, 32, 0);

    const end = new Date();
    end.setHours(13, 35, 0);

    // ------ BEFORE START ---------
    if (now < start) {
      return res.json({ status: "not_started" });
    }

    // ----- AFTER END -------
    if (now > end || !electionStarted) {
      return res.json({ status: "ended" });
    }

    const cleanVoterId = voter_id.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanDob = dob.trim();

    // ------- VERIFY VOTER DETAILS ---------
    const result = await client.query(
      `SELECT * FROM voters
       WHERE TRIM(voter_id) = TRIM($1)
       AND LOWER(TRIM(name)) = LOWER(TRIM($2))
       AND LOWER(TRIM(email)) = LOWER(TRIM($3))
       AND dob = $4`,
      [cleanVoterId, cleanName, cleanEmail, cleanDob]
    );

    if (result.rows.length === 0) {
      return res.json({ status: "invalid_details" });
    }

    const voter = result.rows[0];

    if (voter.registered !== true) {
      return res.json({ status: "not_registered" });
    }

    if (voter.has_voted === true) {
      return res.json({ status: "already_voted" });
    }

    const sessionId = crypto.randomUUID();

    sessions[sessionId] = {
      voter_id,
      verified: false,

      otp: null,
      otpExpires: null,

      attempts: 0,
      lockedUntil: null,
      
      requests: [] // for rate limiting
    };

    return res.json({
      status: "valid",
      sessionId
    });

  } catch (err) {
    console.error("CHECK VOTER ERROR:", err);
    return res.json({ status: "error" });
  }
});


// ----------- SEND OTP (EMAIL) ----------------
app.post("/send-otp", async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessions[sessionId]) {
      return res.json({ status: "invalid_session" });
    }

    const session = sessions[sessionId];
    const now = Date.now();

// --------- LOCK CHECK -------------
    if (session.lockedUntil && now < session.lockedUntil) {
      return res.json({ status: "locked" });
    }

    session.requests = session.requests.filter(
      t => now - t < 60000
    );

// -------- check limit -------------
    if (session.requests.length >= MAX_OTP_REQUESTS) {
      return res.json({ status: "too_many_requests" });
    }

// --------- add new request ----------------
    session.requests.push(now);

// ----------- GET EMAIL FROM DB ----------------
    const result = await client.query(
      "SELECT email FROM voters WHERE voter_id=$1",
      [session.voter_id]
    );

    const email = result.rows[0].email;

     if (!email) {
      return res.json({ status: "no_email_found" });
    }

// ---------- ENERATE OTP ---------------
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    session.otp = otp;
    session.otpExpires = now + OTP_EXPIRY_TIME;
    session.attempts = 0;
    session.verified = false;    

// -------- SEND EMAIL ------------
    await transporter.sendMail({
      from: "jadenglow1@gmail.com",
      to: email,
      subject: "Voting OTP Verification",
      text: `Your OTP is: ${otp}. It is valid for 5 minutes.`
    });

    console.log("OTP SENT:", otp);

    return res.json({ status: "otp_sent" });

  } catch (err) {
    console.error("EMAIL ERROR:", err);
    return res.json({ status: "email_failed", error: err.message });
  }
});


// --------------- VERIFY OTP ---------------------
app.post("/verify-otp", (req, res) => {
  const { sessionId, otp } = req.body;

  if (!sessions[sessionId]) {
    return res.json({ status: "invalid_session" });
  }

  const session = sessions[sessionId];
  const now = Date.now();

  if (session.lockedUntil && now < session.lockedUntil) {
    return res.json({ status: "locked" });
  }

  if (!session.otp || now > session.otpExpires) {
    return res.json({ status: "otp_expired" });
  }

// --------- SAFE STRING COMPARISON ------------
  if (String(session.otp) !== String(otp).trim()) {
    session.attempts = (session.attempts || 0) + 1;

    if (session.attempts >= MAX_ATTEMPTS) {
      session.lockedUntil = now + LOCK_TIME;
      session.otp = null;
      return res.json({ status: "locked_wrong_attempts" });
    }

    return res.json({ status: "wrong_otp" });
  }

  session.verified = true;
  session.otp = null;
  return res.json({ status: "success" });
});


// -------------- Mark Voted ------------------------------
app.post("/mark-voted", async (req, res) => {
  try {
    const { voter_id, sessionId, president, primeMinister, mayor } = req.body;

    console.log("Incoming vote:", {
      voter_id,
      president,
      primeMinister,
      mayor
    });

    if (!sessions[sessionId] || !sessions[sessionId].verified) {
      return res.json({ status: "unauthorized" });
    }

// -------- Prevent empty votes -----------
    if (!president || !primeMinister || !mayor) {
      return res.json({ status: "missing_vote_data" });
    }

// ----- Insert vote FIRST (important) -----
    await client.query(
      `INSERT INTO vote_data (voter_id, president, prime_minister, mayor)
       VALUES ($1, $2, $3, $4)`,
      [voter_id, president, primeMinister, mayor]
    );

    console.log("Vote inserted successfully");

// ----- mark voted -----
    await client.query(
      "UPDATE voters SET has_voted = true WHERE voter_id = $1",
      [voter_id]
    );

    delete sessions[sessionId];

    return res.json({ status: "success" });

  } catch (err) {
    console.error("ERROR in /mark-voted:", err);
    return res.json({ status: "error", error: err.message });
  }
});


// ---------------- Results --------------------------
app.get("/results", async (req, res) => {
  try {
     const result = await client.query(`
      SELECT candidate, COUNT(*) as votes FROM (
        SELECT president AS candidate FROM vote_data
        UNION ALL
        SELECT prime_minister FROM vote_data
        UNION ALL
        SELECT mayor FROM vote_data
      ) AS all_votes
      GROUP BY candidate
    `);

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.json([]);
  }
});


// ------------------ START SERVER ----------------------
app.listen(5000, () => {
  console.log("Server running on port 5000");
});