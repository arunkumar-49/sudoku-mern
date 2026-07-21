const verificationEmailTemplate = (name, otp) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #0f0f1a; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 40px auto; background: #1a1a2e; border-radius: 16px; overflow: hidden; border: 1px solid #2a2a4a; }
    .header { background: linear-gradient(135deg, #6c63ff 0%, #3ecfcf 100%); padding: 32px; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 28px; letter-spacing: 1px; }
    .header p { color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px; }
    .body { padding: 36px; color: #c8c8e8; }
    .body p { line-height: 1.7; font-size: 15px; margin: 0 0 16px; }
    .otp-box { background: #0f0f1a; border: 2px solid #6c63ff; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
    .otp-code { font-size: 42px; font-weight: 700; letter-spacing: 12px; color: #6c63ff; font-family: monospace; }
    .otp-hint { font-size: 13px; color: #888; margin-top: 8px; }
    .footer { text-align: center; padding: 20px; font-size: 12px; color: #555; border-top: 1px solid #2a2a4a; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 Sudoku Game</h1>
      <p>Email Verification</p>
    </div>
    <div class="body">
      <p>Hi <strong style="color: #6c63ff;">${name}</strong>,</p>
      <p>Welcome to Sudoku Game! Use the code below to verify your email address:</p>
      <div class="otp-box">
        <div class="otp-code">${otp}</div>
        <div class="otp-hint">This code expires in 15 minutes</div>
      </div>
      <p>If you didn't create an account, you can safely ignore this email.</p>
    </div>
    <div class="footer">© 2026 Sudoku Game · Made with ♟️</div>
  </div>
</body>
</html>
`;

module.exports = { verificationEmailTemplate };
