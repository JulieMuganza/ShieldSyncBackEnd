import { Request, Response } from "express";
import {
  saveChat,
  fetchUserChats,
  fetchMessages,
  updateLastMessage,
  findOrCreateChat,
  markMessagesAsSeen,
  getChatById,
  getAllChats,
  getUnseenCount,
} from "./chat.service";

export const getUserChats = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    const chats = await fetchUserChats(userId);
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch user chats" });
  }
};

export const getChatMessages = async (req: Request, res: Response) => {
  try {
    const chatId = req.params.id;
    const messages = await fetchMessages(chatId);
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

export const updateChatLastMessage = async (req: Request, res: Response) => {
  try {
    const { chatId, message } = req.body;
    const updatedChat = await updateLastMessage(chatId, message);
    res.status(200).json(updatedChat);
  } catch (error) {
    res.status(500).json({ error: "Failed to update last message" });
  }
};

export const findOrCreateUserChat = async (req: Request, res: Response) => {
  try {
    const { user1Id, user2Id, roomId, username } = req.body;
    const chat = await findOrCreateChat(user1Id, user2Id, roomId, username);
    res.status(200).json(chat);
  } catch (error) {
    res.status(500).json({ error: "Failed to find or create chat" });
  }
};

export const markMessagesSeen = async (req: Request, res: Response) => {
  try {
    const { chatId, userId } = req.body;
 
 if (!chatId || !userId) return;

console.log("chatId: c", chatId, "userId: c", userId)
    await markMessagesAsSeen(chatId, userId);
    res.status(200).json({ message: "Messages marked as seen" });
  } catch (error) {
    res.status(500).json({ error: "Failed to mark messages as seen" });
  }
};

export const getChatRoom = async (req: Request, res: Response) => {
  try {
    const chatId = req.params.id;
    const chat = await getChatById(chatId);
    res.status(200).json(chat);
  } catch (error) {
    res.status(500).json({ error: "Failed to get chat room" });
  }
};

export const getUserChatRooms = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }
      
    const chats = await fetchUserChats(userId);
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ error: "Failed to get user chat rooms" });
  }
};

export const getAllChatRooms = async (req: Request, res: Response) => {
  try {
    const chats = await getAllChats();
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ error: "Failed to get all chat rooms" });
  }
};

export const getUnseenMessagesCount = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const count = await getUnseenCount(userId);
    res.status(200).json({ count });
  } catch (error) {
    res.status(500).json({ error: "Failed to get unseen count" });
  }
};
