const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function signAccessToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role, name: user.name }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES || '15m',
  });
}

function signRefreshToken(user) {
  // jwtid makes every refresh token unique, so rotation always revokes the old one
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_REFRESH_SECRET, {
    jwtid: crypto.randomUUID(),
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES || '7d',
  });
}

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_ACCESS_SECRET);
const verifyRefreshToken = (token) => jwt.verify(token, process.env.JWT_REFRESH_SECRET);

// Store only a hash of the refresh token in the DB
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken };
