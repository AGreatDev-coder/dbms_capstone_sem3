/**
 * LIFE-LINK Automated Credential Dispatch & Notification Service
 * Dispatches generated temporary passwords and approval notices to users.
 */

const nodemailer = require('nodemailer');

function generateTemporaryPassword(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  let pass = 'LL-';
  for (let i = 0; i < length; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass;
}

function createTransporter() {
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (!smtpUser || !smtpPass) {
    return null;
  }

  // If SMTP_HOST is explicitly provided, use custom SMTP; otherwise default to Gmail
  if (process.env.SMTP_HOST) {
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });
}

async function sendApprovalEmail({ email, username, fullName, role, tempPassword, hospitalName, approvedBy }) {
  const timestamp = new Date().toISOString();
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const fromAddress = process.env.SMTP_FROM || smtpUser;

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

  const transporter = createTransporter();
  if (!transporter) {
    console.warn('[EMAIL SERVICE] SMTP_USER/SMTP_PASS (or EMAIL_USER/EMAIL_PASS) not configured. Email not sent externally.');
    return {
      success: true,
      emailSent: false,
      emailMode: 'console_only',
      emailError: 'SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on the server.',
      recipient: email,
      username,
      tempPassword,
      dispatchedAt: timestamp,
    };
  }

  try {
    const info = await transporter.sendMail({
      from: `"LIFE-LINK Portal" <${fromAddress}>`,
      to: email,
      subject: `Your LIFE-LINK Account Has Been Approved (${role})`,
      text: `Dear ${fullName},\n\nYour registration request for LIFE-LINK has been approved by ${approvedBy}.\n\nFacility: ${hospitalName || 'Universal Healthcare Network'}\nRole: ${role}\nUsername: ${username}\nTemporary Password: ${tempPassword}\n\nPlease sign in at the LIFE-LINK portal and keep your credentials secure.\n\nRegards,\nLIFE-LINK Administration`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e5e7eb; padding: 24px; background: #ffffff;">
          <h2 style="color: #991b1b; margin-top: 0;">LIFE-LINK Account Approved</h2>
          <p>Dear <strong>${fullName}</strong>,</p>
          <p>Your registration request for the <strong>LIFE-LINK Blood Bank &amp; Organ Donor Network</strong> has been verified and approved by <strong>${approvedBy}</strong>.</p>
          <div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; margin: 16px 0; font-family: monospace;">
            <p style="margin: 4px 0;"><strong>Role:</strong> ${role}</p>
            <p style="margin: 4px 0;"><strong>Facility:</strong> ${hospitalName || 'Universal Healthcare Network'}</p>
            <p style="margin: 4px 0;"><strong>Username:</strong> ${username}</p>
            <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <span style="color: #991b1b; font-weight: bold;">${tempPassword}</span></p>
          </div>
          <p style="font-size: 13px; color: #4b5563;">Please use these credentials to sign in to the LIFE-LINK portal.</p>
        </div>
      `,
    });

    console.log(`[EMAIL SERVICE] Live SMTP message delivered to ${email} (MessageId: ${info.messageId}).`);
    return {
      success: true,
      emailSent: true,
      emailMode: 'smtp',
      messageId: info.messageId,
      recipient: email,
      username,
      tempPassword,
      dispatchedAt: timestamp,
    };
  } catch (smtpErr) {
    console.error(`[EMAIL SERVICE] SMTP dispatch failed for ${email}: ${smtpErr.message}`);
    return {
      success: true,
      emailSent: false,
      emailMode: 'smtp_failed',
      emailError: smtpErr.message,
      recipient: email,
      username,
      tempPassword,
      dispatchedAt: timestamp,
    };
  }
}

module.exports = {
  generateTemporaryPassword,
  sendApprovalEmail,
};
