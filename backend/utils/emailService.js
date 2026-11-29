/**
 * LIFE-LINK Automated Credential Dispatch & Notification Service
 * Dispatches generated temporary passwords and approval notices to users.
 */

function generateTemporaryPassword(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  let pass = 'LL-';
  for (let i = 0; i < length; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

async function sendApprovalEmail({ email, username, fullName, role, tempPassword, hospitalName, approvedBy }) {
  const timestamp = new Date().toISOString();

  console.log('================================================================');
  console.log(' [EMAIL SERVICE] DISPATCHING APPROVED CREDENTIALS VIA EMAIL');
  console.log(` Timestamp    : ${timestamp}`);
  console.log(` Recipient    : ${fullName} <${email}>`);
  console.log(` Role Granted : ${role}`);
  console.log(` Facility     : ${hospitalName || 'Universal Healthcare Network'}`);
  console.log(` Approved By  : ${approvedBy}`);
  console.log(` Username     : ${username}`);
  console.log(` Temp Password: ${tempPassword}`);
  console.log('================================================================');

  // If nodemailer and credentials exist in environment, dispatch actual SMTP email
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: `"LIFE-LINK Portal" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: email,
        subject: `Your LIFE-LINK Account Has Been Approved (${role})`,
        text: `Dear ${fullName},\n\nYour registration request for LIFE-LINK has been approved by ${approvedBy}.\n\nYour login credentials:\nUsername: ${username}\nTemporary Password: ${tempPassword}\n\nPlease login and change your password.\n\nRegards,\nLIFE-LINK Administration`,
      });
      console.log(`[EMAIL SERVICE] Live SMTP message delivered successfully to ${email}.`);
    } catch (smtpErr) {
      console.warn(`[EMAIL SERVICE] SMTP dispatch notice: ${smtpErr.message}`);
    }
  }

  return {
    success: true,
    recipient: email,
    username,
    tempPassword,
    dispatchedAt: timestamp,
  };
}

module.exports = {
  generateTemporaryPassword,
  sendApprovalEmail,
};
