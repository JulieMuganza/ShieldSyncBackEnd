import { Server, Socket } from "socket.io";
import { saveChat } from "../modules/chat/chat.service";
import { fetchUserChats, fetchMessages } from "../modules/chat/chat.service";

export const handleSocketConnection = (io: Server): void => {
  const onlineUsers = new Map<string, string>();

  io.on("connection", (socket: Socket) => {
    socket.on("joinRoom", ({ room, userId, activeRoom }) => {
      socket.join(activeRoom);
    });

    socket.on("userLogin", (userId: string) => {
      onlineUsers.set(userId, socket.id);
      io.emit("onlineUsers", Array.from(onlineUsers.keys()));
    });

    socket.on("userOnline", (userId: string) => {
      onlineUsers.set(userId, socket.id);
      io.emit("updateOnlineUsers", Array.from(onlineUsers.keys()));
    });

    socket.on("disconnect", () => {
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          io.emit("onlineUsers", Array.from(onlineUsers.keys()));
          break;
        }
      }
    });

    socket.on("receiveMessage", async (message) => {
      if (!message || !message.text || !message.userid || !message.receiver || !message.room) {
        console.error("Invalid message format:", message.text,
          message.userid,
          message.receiver,
          message.room,
          message.username);
        return;
      }
      try {
        await saveChat(
          message.text,
          message.userid,
          message.receiver,
          message.room,
          message.username,
          message.room,
          message.fileId,
          message.fileUrl,
          message.fileName,
          message.fileType 
        );

        io.to(message.room).emit("messageReceived", {
          ...message,
          created_at: new Date(),
        });
      } catch (error) {
        console.error("Error saving message:", error);
      }
    });

    socket.on("fetchMessage", async (data, callback) => {
      try {

        const result = await fetchMessages(data.chatid);
        
        socket.emit("messagesFetched", result);
        callback?.({ success: true, data: result });
      } catch (error) {
        console.error("Error fetching messages:", error);
        socket.emit("fetchError", { error: "Failed to fetch messages" });
        callback?.({ success: false, error: "Failed to fetch messages" });
      }
    });

    socket.on("fetchChats", async (data, callback) => {
      try {
        const result = await fetchUserChats(data.userId);
        socket.emit("chatsFetched", result);
        callback?.({ success: true, data: result });
      } catch (error) {
        console.error("Error fetching chats:", error);
        socket.emit("fetchError", { error: "Failed to fetch chats" });
        callback?.({ success: false, error: "Failed to fetch chats" });
      }
    });
  });
};
