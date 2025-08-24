import { Router } from "express";
import {
  getUserChats,
  getChatMessages,
  updateChatLastMessage,
  findOrCreateUserChat,
  markMessagesSeen,
  getChatRoom,
  getUserChatRooms,
  getAllChatRooms,
  getUnseenMessagesCount,
} from "./chat.controller";

const router = Router();
router.get("/user/:id", getUserChats);
router.get("/messages/:id", getChatMessages);
router.put("/last-message", updateChatLastMessage);
router.post("/find-or-create", findOrCreateUserChat);
router.post("/mark-as-seen", markMessagesSeen);
router.get("/chats/:id", getChatRoom);
router.get("/chats", getAllChatRooms);
router.get("/unseen-count/:userId", getUnseenMessagesCount);

export default router;
