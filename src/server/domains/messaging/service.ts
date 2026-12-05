import { prisma } from '../../../lib/db.js';

export class MessagingService {
  // Create or get conversation between two users
  async getOrCreateConversation(userOneId: string, userTwoId: string, userOneName: string, userTwoName: string) {
    // Try to find existing conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        OR: [
          { userOneId, userTwoId },
          { userOneId: userTwoId, userTwoId: userOneId },
        ],
      },
    });

    if (!conversation) {
      // Create new conversation
      conversation = await prisma.conversation.create({
        data: {
          userOneId,
          userOneName,
          userTwoId,
          userTwoName,
        },
      });
    }

    return conversation;
  }

  // Get conversation by ID
  async getConversation(conversationId: string) {
    return prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  // Get all conversations for a user
  async getUserConversations(userId: string) {
    return prisma.conversation.findMany({
      where: {
        OR: [{ userOneId: userId }, { userTwoId: userId }],
      },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  // Send a message
  async sendMessage(data: {
    conversationId: string;
    senderId: string;
    senderName: string;
    content: string;
  }) {
    const message = await prisma.message.create({
      data,
    });

    // Update conversation's lastMessageAt
    await prisma.conversation.update({
      where: { id: data.conversationId },
      data: { lastMessageAt: new Date() },
    });

    return message;
  }

  // Mark messages as read
  async markMessagesAsRead(conversationId: string, userId: string) {
    await prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId }, // Only mark messages from other users
        isRead: false,
      },
      data: { isRead: true },
    });
  }

  // Get unread message count for a user
  async getUnreadCount(userId: string) {
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ userOneId: userId }, { userTwoId: userId }],
      },
      select: { id: true },
    });

    const conversationIds = conversations.map((c) => c.id);

    const unreadCount = await prisma.message.count({
      where: {
        conversationId: { in: conversationIds },
        senderId: { not: userId },
        isRead: false,
      },
    });

    return unreadCount;
  }
}

export const messagingService = new MessagingService();
