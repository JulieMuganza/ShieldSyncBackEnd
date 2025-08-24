// auth.controller.ts
import { Request, Response, NextFunction } from "express";
import {
  createUser,
  findUserByEmail,
  validatePassword,
  generateToken,
  verifyUser,
  generatePasswordResetToken,
  resetPasswordWithToken,
} from "./auth.service";

// Extend Express Request interface to include 'user'
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: string };
    }
  }
}
import { generateOtp, verifyOtp } from "./otp.service";
import {
  sendNewAccountEmail,
  sendOtpEmail,
  sendPasswordResetEmail,
} from "./email.service";
import { prisma } from "config/prisma";
// Add this import for JWT verification
import jwt from "jsonwebtoken";

// Utility function to safely get error message
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

export const signup = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { name, email, password } = req.body; // Removed role from request body
  const role = "staff"; // Default role set to 'staff'

  try {
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      res.status(409).json({ error: "User already exists" });
      return;
    }

    await createUser(name, email, password, role);
    const otp = await generateOtp(email);
    await sendOtpEmail(email, otp);

    res.status(201).json({ message: "User created. OTP sent to email." });
  } catch (err) {
    res.status(500).json({
      error: "Signup failed",
      details: getErrorMessage(err),
    });
  }
};

export const verifyOtpHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { email, otp } = req.body;

  try {
    const isValid = await verifyOtp(email, otp);
    if (!isValid) {
      res.status(401).json({ error: "Invalid or expired OTP" });
      return;
    }

    await verifyUser(email);
    res.status(200).json({ message: "Email verified successfully" });
  } catch (err) {
    res.status(500).json({
      error: "OTP verification failed",
      details: getErrorMessage(err),
    });
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { email, password } = req.body;

  try {
    const user = await findUserByEmail(email);
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }

    if (!user.isVerified) {
      res.status(403).json({ error: "Please verify your email first" });
      return;
    }

    const isValid = await validatePassword(password, user.password);
    if (!isValid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = generateToken(user.id, user.role);

    let dashboard = "/dashboard";
    switch (user.role) {
      case "admin":
        dashboard = "/adminDashboard";
        break;
      case "staff":
        dashboard = "/staffDashboard";
        break;
      case "auditor":
        dashboard = "/auditorDashboard";
        break;
    }

    // 2. Then send the JSON response
    res.status(200).json({
      token,
      dashboard,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: "Login failed",
      details: getErrorMessage(err),
    });
  }
};

// Logout handler
export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .status(200)
    .json({ message: "Logged out successfully" });
};

// GET all users (admin only)
export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
      },
    });

    res.status(200).json({ users });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

// Admin creates user
export const createUserByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { name, email, role } = req.body;

  try {
    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      res.status(409).json({ error: "User already exists" });
      return;
    }

    const defaultPassword = Math.random().toString(36).slice(-8);
    const user = await createUser(name, email, defaultPassword, role);

    await sendNewAccountEmail(email, defaultPassword);

    res.status(201).json({
      message: "User created and password sent via email",
      user,
    });
  } catch (err) {
    res.status(500).json({ error: "Admin user creation failed" });
  }
};

export const verifyAuth = (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ authenticated: false });
    return; // Just exit the function without returning a value
  }
  res.json({
    authenticated: true,
    user: req.user,
  });
};

export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { email } = req.body;

  try {
    const user = await findUserByEmail(email);
    if (user && user.isVerified) {
      const resetToken = await generatePasswordResetToken(email);
      await sendPasswordResetEmail(email, resetToken);
    }

    res.status(200).json({
      message:
        "If account exists and is verified, reset instructions will be sent",
    });
  } catch (err) {
    res.status(500).json({
      error: "Password reset failed",
      details: getErrorMessage(err),
    });
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { token, newPassword } = req.body;

  try {
    await resetPasswordWithToken(token, newPassword);
    res.status(200).json({ message: "Password reset successfully" });
  } catch (err) {
    const message = getErrorMessage(err);
    const status = message.includes("expired") ? 410 : 400;
    res.status(status).json({ error: message });
  }
};

export const updateUserFields = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { userId } = req.params;
  const updateData = req.body;

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    res.status(200).json({ message: "User updated", user });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to update user", details: String(err) });
  }
};

export const changeUserRole = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { userId } = req.params;
  const { role } = req.body;

  if (!["admin", "staff", "auditor"].includes(role)) {
    res.status(400).json({ error: "Invalid role" });
    return;
  }

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role },
    });

    res.status(200).json({ message: "User role updated", updatedUser });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to update role", details: String(err) });
  }
};

export const deleteUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { userId } = req.params;

  try {
    await prisma.user.delete({ where: { id: userId } });
    res.status(200).json({ message: "User deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to delete user", details: String(err) });
  }
};
export const getUser = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { userId } = req.params;

  try {
     const user= await prisma.user.findUnique({ where: { id: userId } });
    res.status(200).json(user);
  } catch (err) {
    res
      .status(500)
      .json({ error: "Failed to delete user", details: String(err) });
  }
};
