const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  },
  tls: { rejectUnauthorized: false }
});

async function sendOtpEmail(toEmail, otp) {
  const mailOptions = {
    from: `"QLTV - Thư viện" <${process.env.MAIL_USER}>`,
    to: toEmail,
    subject: '[QLTV] Mã OTP đặt lại mật khẩu',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 32px;">
        <h2 style="color: #1a73e8;">📚 QLTV - Hệ thống Thư viện</h2>
        <p>Xin chào,</p>
        <p>Bạn vừa yêu cầu đặt lại mật khẩu. Mã OTP của bạn là:</p>
        <div style="font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #1a73e8; text-align: center; padding: 16px; background: #f0f4ff; border-radius: 8px; margin: 16px 0;">
          ${otp}
        </div>
        <p style="color: #888;">Mã này có hiệu lực trong <strong>5 phút</strong>. Vui lòng không chia sẻ mã này với bất kỳ ai.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
        <p style="color: #aaa; font-size: 12px;">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
      </div>
    `
  };

  return transporter.sendMail(mailOptions);
}

async function sendWelcomeEmail(toEmail, name) {
  const mailOptions = {
    from: `"QLTV - Thư viện" <${process.env.MAIL_USER}>`,
    to: toEmail,
    subject: '[QLTV] Chào mừng bạn đến với Thư viện!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; border: 1px solid #e0e0e0; border-radius: 8px; padding: 32px;">
        <h2 style="color: #1a73e8;">📚 QLTV - Hệ thống Thư viện</h2>
        <p>Xin chào <strong>${name}</strong>,</p>
        <p>Tài khoản của bạn đã được tạo thành công. Chào mừng bạn đến với hệ thống Thư viện QLTV!</p>
        <p>Bạn có thể đăng nhập tại địa chỉ: <a href="http://127.0.0.1:5500/frontend/pages/login.html">Trang đăng nhập</a></p>
        <ul style="color: #555;">
          <li>Khám phá kho sách đa dạng</li>
          <li>Mượn sách miễn phí hoặc thuê sách mới với giá ưu đãi</li>
          <li>Theo dõi lịch sử mượn trả của bạn</li>
        </ul>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
        <p style="color: #aaa; font-size: 12px;">Đây là email tự động, vui lòng không trả lời email này.</p>
      </div>
    `
  };

  return transporter.sendMail(mailOptions);
}

module.exports = { sendOtpEmail, sendWelcomeEmail };

