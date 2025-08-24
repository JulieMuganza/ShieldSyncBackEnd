import { prisma } from "../../config/prisma";

export const saveMessage = async (
  text: string,
  userId: string,
  receiverId: string,
  roomId: string,
  username: string
) => {
  try {
    const chat = await prisma.chat.upsert({
      where: {
        user1Id_user2Id: { user1Id: userId, user2Id: receiverId },
      },
      update: {
        lastMessage: text,
        seenBy: { set: [userId] },
      },
      create: {
        user1Id: userId,
        user2Id: receiverId,
        lastMessage: text,
        roomId,
        username,
        seenBy: [userId],
      },
    });

    return await prisma.message.create({
      data: {
        text,
        userId,
        chatId: chat.id,
        receiverId,
        roomId,
        username,
        seen: false,
      },
    });
  } catch (error) {
    console.error("Error saving message:", error);
    throw error;
  }
};

export const fetchMessagesForChat = async (chatId: string) => {
  try {
    return await prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: "asc" },
    });
  } catch (error) {
    console.error("Error fetching messages:", error);
    throw error;
  }
};

export const getChatBetweenUsers = async (user1Id: string, user2Id: string) => {
  return await prisma.chat.findFirst({
    where: {
      OR: [
        { user1Id, user2Id },
        { user1Id: user2Id, user2Id: user1Id },
      ],
    },
  });
};

export const updateChat = async (
  chatId: string,
  lastMessage: string,
  seenByUserId: string
) => {
  return await prisma.chat.update({
    where: { id: chatId },
    data: {
      lastMessage,
      seenBy: { push: seenByUserId },
    },
  });
};

export const getUserChats = async (userId: string) => {
  return await prisma.chat.findMany({
    where: {
      OR: [{ user1Id: userId }, { user2Id: userId }],
    },
    orderBy: { createdAt: "desc" },
    include: { user1: true, user2: true },
  });
};

export const markMessagesAsSeenForChat = async (
  chatId: string,
  userId: string
) => {
  await prisma.$transaction([
    prisma.chat.update({
      where: { id: chatId },
      data: { seenBy: { push: userId } },
    }),
    prisma.message.updateMany({
      where: { chatId, userId: { not: userId }, seen: false },
      data: { seen: true },
    }),
  ]);
};
