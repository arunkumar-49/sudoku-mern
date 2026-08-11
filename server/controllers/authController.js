const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail } = require('../config/mailer');
const { verificationEmailTemplate } = require('../utils/emailTemplates');

// ─── Token Helpers ─────────────────────────────────────────────────────────────
const generateAccessToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '15m' });

const generateRefreshToken = (id) =>
  jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  });

const setTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000, // 15 min
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ─── @POST /api/auth/register ─────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min

    const user = await User.create({
      name,
      email,
      password,
      verifyToken: otp,
      verifyTokenExpiry: otpExpiry,
    });

    try {
        await sendEmail({
          to: email,
          subject: '🎯 Verify your Sudoku Game account',
          html: verificationEmailTemplate(name, otp),
        });
      } catch (emailErr) {
        console.log('\n=============================================');
        console.log(`⚠️  EMAIL NOT SENT! Verification Code (OTP) is: ${otp}`);
        console.log('=============================================\n');
      }

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please check your email for the verification code.',
      userId: user._id,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/verify-email ─────────────────────────────────────────────
const verifyEmail = async (req, res, next) => {
  try {
    const { userId, otp } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Email already verified' });
    }

    if (user.verifyToken !== otp || new Date() > user.verifyTokenExpiry) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.verifyToken = undefined;
    user.verifyTokenExpiry = undefined;
    await user.save();

    // Auto-login after verification
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);

    res.json({
      success: true,
      message: 'Email verified successfully!',
      token: accessToken,
      user: { _id: user._id, name: user.name, email: user.email, avatar: user.avatar, isVerified: true, stats: user.stats },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/resend-verify ───────────────────────────────────────────
const resendVerify = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId);

    if (!user || user.isVerified) {
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }

    const otp = generateOTP();
    user.verifyToken = otp;
    user.verifyTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    try {
        await sendEmail({
          to: user.email,
          subject: '🎯 New verification code - Sudoku Game',
          html: verificationEmailTemplate(user.name, otp),
        });
      } catch (emailErr) {
        console.log('\n=============================================');
        console.log(`⚠️  EMAIL NOT SENT! New Verification Code (OTP) is: ${otp}`);
        console.log('=============================================\n');
      }

    res.json({ success: true, message: 'New verification code sent!' });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/auth/login ────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !user.password) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    user.refreshToken = refreshToken;
    await user.save();

    setTokenCookies(res, accessToken, refreshToken);

    res.json({
      success: true,
      token: accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isVerified: user.isVerified,
        stats: user.stats,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/auth/google/callback ──────────────────────────────────────────
const googleCallback = async (req, res) => {
  const user = req.user;
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshToken = refreshToken;
  await user.save();

  setTokenCookies(res, accessToken, refreshToken);

  // Redirect to frontend with token
  res.redirect(`${process.env.CLIENT_URL}/auth/google/success?token=${accessToken}`);
};

// ─── @POST /api/auth/logout ───────────────────────────────────────────────────
const logout = async (req, res, next) => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
    }
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/auth/me ────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// ─── @POST /api/auth/refresh ──────────────────────────────────────────────────
const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'No refresh token' });

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);
    user.refreshToken = newRefreshToken;
    await user.save();

    setTokenCookies(res, newAccessToken, newRefreshToken);

    res.json({ success: true, token: newAccessToken });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, verifyEmail, resendVerify, login, googleCallback, logout, getMe, refreshToken };
