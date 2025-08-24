// src/modules/auth/email.service.ts

import nodemailer from "nodemailer";

export async function sendOtpEmail(email: string, otp: string) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER!,
      pass: process.env.EMAIL_PASS!,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER!,
    to: email,
    subject: "ShieldSync OTP Verification",
    text: `Your OTP code is: ${otp}. It will expire in 10 minutes.`,
  };
  // console.log(mailOptions);

  await transporter.sendMail(mailOptions);
}
export async function sendPasswordResetEmail(
  email: string,
  resetToken: string
) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER!,
      pass: process.env.EMAIL_PASS!,
    },
  });

  const resetLink = `${process.env.FRONTEND_URL}/resetPassword?token=${resetToken}`;

  const mailOptions = {
    from: process.env.EMAIL_USER!,
    to: email,
    subject: "ShieldSync Password Reset",
    html: `
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetLink}">Reset Password</a>
      <p>This link will expire in 15 minutes.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
}
export async function sendNewAccountEmail(email: string, password: string) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER!,
      pass: process.env.EMAIL_PASS!,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER!,
    to: email,
    subject: "Your ShieldSync Account Details",
    html: `
      <p>An account has been created for you on <strong>ShieldSync</strong>.</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Temporary Password:</strong> ${password}</p>
      <p>Please log in and change your password immediately.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
}
