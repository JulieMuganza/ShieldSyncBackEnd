// auth.route.ts
import { Router } from "express";
import { verifyToken } from '../../middleware/auth.middleware';
import {
  signup,
  verifyOtpHandler,
  login,
  forgotPassword,
  resetPassword,
  createUserByAdmin,
  getAllUsers,
  changeUserRole,
  deleteUser,
  getUser,
  updateUserFields,
  verifyAuth,
  logout,
} from "./auth.controller";

const router = Router();

router.post("/signup", signup);
router.post("/verify-otp", verifyOtpHandler);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/users", getAllUsers);
router.post("/admin/create-user", createUserByAdmin);
router.put("/users/:userId/activate", updateUserFields);
router.put("/users/:userId/role", changeUserRole);
router.delete("/users/:userId", deleteUser);
router.get("/users/:userId", getUser);
router.get('/verify', verifyToken, verifyAuth);
router.post("/logout", logout);

export default router;
