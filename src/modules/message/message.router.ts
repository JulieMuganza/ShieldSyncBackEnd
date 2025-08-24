import { Router } from "express";
import {
  createMessage,
  getMessages,
  getChatForUsers,
  updateChatInfo,
  getUserChatList,
  markMessagesSeen,
} from "./message.controller";

const router = Router();

router.post("/", createMessage);
router.get("/:chatId", getMessages);
router.get("/chat/:user1Id/:user2Id", getChatForUsers);
router.put("/update-chat", updateChatInfo);
router.get("/user/:userId", getUserChatList);
router.post("/mark-seen", markMessagesSeen);

export default router;
