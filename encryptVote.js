const crypto = require('crypto');

// sample public key // 

const publicKey = `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_HERE
-----END PUBLIC KEY-----`;

const vote = "1";

const encryptedVote = crypto.publicEncrypt(
  publicKey,
  Buffer.from(vote)
);

console.log("Encrypted Vote:", encryptedVote.toString("hex"));
