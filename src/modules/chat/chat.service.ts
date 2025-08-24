import { prisma } from "../../config/prisma";

export const saveChat = async (
  text: string,
  userId: string,
  receiverId: string,
  roomId: string,
  username: string,
  activeChatId: string | null,
  fileId: string | null,
  fileUrl: string | null,
  fileName: string | null,
  fileType: string | null
) => {
  try {
    let chat;

    if (activeChatId) {
      const existingChat = await prisma.chat.findUnique({
        where: { id: activeChatId },
      });

      if (!existingChat) {
        chat = await prisma.chat.create({
          data: {
            user1Id: userId,
            user2Id: receiverId,
            lastMessage: text,
            roomId,
            username,
            seenBy: [userId],
          },
        });
      } else {
        chat = existingChat;
      }
    } else {
      chat = await prisma.chat.create({
        data: {
          user1Id: userId,
          user2Id: receiverId,
          lastMessage: text,
          roomId,
          username,
          seenBy: [userId],
        },
      });
    }

    console.log("fieldId", fileId)

    const message = await prisma.message.create({
      data: {
        text,
        userId,
        chatId: chat.id,
        receiverId,
        roomId,
        username,
        seen: userId == receiverId ? true : false,
        fileId,
        fileUrl,
        fileName,
        fileType
      },
    });

    await prisma.chat.update({
      where: { id: chat.id },
      data: { lastMessage: text },
    });

    return message;
  } catch (error) {
    console.error("Error saving chat:", error);
    throw error;
  }
};

export const fetchUserChats = async (userId: string) => {
  try {
    return await prisma.chat.findMany({
      where: {
        OR: [{ user1Id: userId }, { user2Id: userId }],
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user1: true,
        user2: true,
      },
    });
  } catch (error) {
    console.error("Error fetching chats:", error);
    throw error;
  }
};

export const fetchMessages = async (chatId: string) => {
  console.log("chid", chatId)
  try {
    if (!chatId) {
      return;
    }

    return await prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: "asc" },
      include: { 
        user: true, 
        file: {
          include: {
            securityScan: true // Include security scan details
          }
        } 
      },
    });
  } catch (error) {
    console.error("Error fetching messages:", error);
    throw error;
  }
};

export const updateLastMessage = async (chatId: string, message: string) => {
  try {
    return await prisma.chat.update({
      where: { id: chatId },
      data: { lastMessage: message },
    });
  } catch (error) {
    console.error("Error updating last message:", error);
    throw error;
  }
};

export const findOrCreateChat = async (
  user1Id: string,
  user2Id: string,
  roomId: string,
  username: string
) => {
  try {
    const existingChat = await prisma.chat.findFirst({
      where: {
        OR: [
          { user1Id, user2Id },
          { user1Id: user2Id, user2Id: user1Id },
        ],
      },
    });

    if (existingChat) return existingChat;

    return await prisma.chat.create({
      data: {
        user1Id,
        user2Id,
        roomId,
        username,
        seenBy: [user1Id],
      },
    });
  } catch (error) {
    console.error("Error finding or creating chat:", error);
    throw error;
  }
};

export const markMessagesAsSeen = async (chatId: string, userId: string) => {
  try {

    // First fetch the current chat to get seenBy array
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      select: { seenBy: true }
    });

    if (!chat) {
      throw new Error("Chat not found");
    }

    await prisma.$transaction([
      // Update chat's seenBy array (avoid duplicates)
      prisma.chat.update({
        where: { id: chatId },
        data: {
          seenBy: {
            set: Array.from(new Set([...(chat.seenBy || []), userId]))
          }
        }
      }),

      // Mark only other users' messages as seen
      prisma.message.updateMany({
        where: {
          chatId,
          userId,
          seen: false
        },
        data: { seen: true },
      }),
    ]);

  } catch (error) {
    console.error("Error marking messages as seen:", error);
    throw error;
  }
};

export const getChatById = async (chatId: string) => {
  return await prisma.chat.findUnique({
    where: { id: chatId },
  });
};

export const getAllChats = async () => {
  return await prisma.chat.findMany();
};

export const getUnseenCount = async (userId: string) => {
  return await prisma.message.count({
    where: {
      receiverId: userId,
      seen: false,
    },
  });
};
