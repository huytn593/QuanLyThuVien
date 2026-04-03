const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { User, Role, PasswordReset } = require('../models');
const { sendOtpEmail, sendWelcomeEmail } = require('../utils/email');

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    let user = await User.findOne({ where: { email } });
    if (user) return res.status(400).json({ success: false, message: 'User already registered.' });

    // Assuming default role 'user' is ID 2, 'admin' is ID 1 per schema data
    let role_id = 2; 
    if (role && role.toLowerCase() === 'admin') {
      role_id = 1;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = await User.create({ name, email, password: hashedPassword, role_id });

    // Send welcome email (non-blocking - don't fail registration if email fails)
    sendWelcomeEmail(email, name).catch(err => console.error('Welcome email failed:', err));

    res.status(201).json({ success: true, message: 'Đăng ký thành công! Vui lòng kiểm tra email.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ 
      where: { email },
      include: [{ model: Role }]
    });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid email or password.' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ success: false, message: 'Invalid email or password.' });

    const roleName = user.Role ? user.Role.name : 'user';
    const token = jwt.sign({ _id: user.id, role: roleName, name: user.name }, process.env.JWT_SECRET, { expiresIn: '1d' });
    
    res.json({ success: true, data: { token, user: { id: user.id, _id: user.id, name: user.name, email: user.email, role: roleName } } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // We do NOT leak if user exists to prevent email enumeration. 
    // Just return success regardless if user exists or not.
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.json({ success: true, message: 'If this email is registered, an OTP will be sent.' });
    }

    // Check if there is an active OTP within last 60 seconds (rate limiting)
    const recentOtp = await PasswordReset.findOne({
      where: {
        email: email,
        created_at: {
          // within last 60s
          [require('sequelize').Op.gt]: new Date(new Date() - 60 * 1000)
        }
      }
    });

    if (recentOtp) {
      return res.status(429).json({ success: false, message: 'Please wait 60 seconds before requesting another OTP.' });
    }

    // Generate 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    
    // Expires in 5 mins
    const expiresAt = new Date(new Date().getTime() + 5 * 60000);

    await PasswordReset.create({
      email,
      otp_hash: otpHash,
      expires_at: expiresAt,
      used: false
    });

    try {
      await sendOtpEmail(email, otp);
    } catch (mailErr) {
      console.error('Mail error:', mailErr);
      return res.status(500).json({ success: false, message: 'Error sending email.' });
    }

    res.json({ success: true, message: 'If this email is registered, an OTP will be sent.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Find the latest active OTP for this email
    const resetRecord = await PasswordReset.findOne({
      where: { email, used: false },
      order: [['created_at', 'DESC']]
    });

    if (!resetRecord) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    if (new Date() > resetRecord.expires_at) {
      return res.status(400).json({ success: false, message: 'OTP has expired.' });
    }

    const isValid = await bcrypt.compare(otp, resetRecord.otp_hash);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    // Mark as used
    resetRecord.used = true;
    await resetRecord.save();

    // Create a temporary password reset token (valid for 10 mins)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = await bcrypt.hash(resetToken, 10);
    
    // We can reuse PasswordReset table to store the reset token as well, but for simplicity
    // we just use a JWT specifically for password reset
    const jwtResetToken = jwt.sign({ email }, process.env.JWT_SECRET + resetToken, { expiresIn: '10m' });

    res.json({ success: true, data: { resetToken: jwtResetToken, secret: resetToken } });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword, resetToken, secret } = req.body;

    try {
      jwt.verify(resetToken, process.env.JWT_SECRET + secret);
    } catch (err) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset session.' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(400).json({ success: false, message: 'User not found.' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ success: true, message: 'Password has been successfully reset.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
