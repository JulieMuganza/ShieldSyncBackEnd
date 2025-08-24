import { Request, Response } from "express";
import {
  saveMessage,
  fetchMessagesForChat,
  getChatBetweenUsers,
  updateChat,
  getUserChats,
  markMessagesAsSeenForChat,
} from "./message.service";

export const createMessage = async (req: Request, res: Response) => {
  try {
    const { text, userId, receiverId, roomId, username } = req.body;
    const message = await saveMessage(
      text,
      userId,
      receiverId,
      roomId,
      username
    );
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ error: "Failed to create message" });
  }
};

export const getMessages = async (req: Request, res: Response) => {
  try {
    const chatId = req.params.chatId;
    const messages = await fetchMessagesForChat(chatId);
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

export const getChatForUsers = async (req: Request, res: Response) => {
  try {
    const { user1Id, user2Id } = req.params;
    const chat = await getChatBetweenUsers(user1Id, user2Id);
    res.status(200).json(chat);
  } catch (error) {
    res.status(500).json({ error: "Failed to get chat" });
  }
};

export const updateChatInfo = async (req: Request, res: Response) => {
  try {
    const { chatId, lastMessage, seenByUserId } = req.body;
    const updatedChat = await updateChat(chatId, lastMessage, seenByUserId);
    res.status(200).json(updatedChat);
  } catch (error) {
    res.status(500).json({ error: "Failed to update chat" });
  }
};

export const getUserChatList = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    const chats = await getUserChats(userId);
    res.status(200).json(chats);
  } catch (error) {
    res.status(500).json({ error: "Failed to get user chats" });
  }
};

export const markMessagesSeen = async (req: Request, res: Response) => {
  try {
    const { chatId, userId } = req.body;
    await markMessagesAsSeenForChat(chatId, userId);
    res.status(200).json({ message: "Messages marked as seen" });
  } catch (error) {
    res.status(500).json({ error: "Failed to mark messages as seen" });
  }
};
