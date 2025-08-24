import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { PrismaClient, Role } from "@prisma/client";
const prisma = new PrismaClient();

/**
 * Create a new user with hashed password
 */
export async function createUser(
  name: string,
  email: string,
  password: string,
  role: Role
) {
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // Start a transaction to ensure both operations succeed or fail together
  return await prisma.$transaction(async (prisma) => {
    // Create the user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
      },
    });

    // If the user is staff/admin, create a chat with themselves
    if (role === 'staff' || role === 'admin') {
      await prisma.chat.create({
        data: {
          user1Id: user.id,
          user2Id: user.id, // Same user for both sides
          username: user.name,
          roomId: `self_${user.id}`, // Custom room ID format
          seenBy: [user.id], // Mark as seen by the user
          lastMessage: "Welcome to your personal chat space!",
        },
      });
    }

    return user;
  });
}

/**
 * Find a user by email
 */
export async function findUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email },
  });
}

/**
 * Compare plain password with hashed password
 */
export async function validatePassword(
  password: string,
  hashedPassword: string
) {
  return await bcrypt.compare(password, hashedPassword);
}

/**
 * Generate JWT token with user ID and role
 */
export function generateToken(userId: string, role: Role) {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET!, {
    expiresIn: "7d",
  });
}

/**
 * Set user as verified after OTP confirmation
 */
export async function verifyUser(email: string) {
  return await prisma.user.update({
    where: { email },
    data: { isVerified: true },
  });
}

/**
 * Generate password reset token (JWT)
 */
export function generatePasswordResetToken(email: string) {
  return jwt.sign({ email }, process.env.JWT_SECRET!, {
    expiresIn: "15m", // Token expires in 15 minutes
  });
}

/**
 * Reset password using token
 */
export async function resetPasswordWithToken(
  token: string,
  newPassword: string
) {
  let decoded: any;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET!);
  } catch (err) {
    throw new Error("Invalid or expired token");
  }

  const email = decoded.email;
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { email },
    data: { password: hashedPassword },
  });
}
