import express from 'express';
import { messagingService } from './service.js';

const router = express.Router();

// Middleware to check if user is authenticated
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Get or create conversation
router.post('/conversations', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name } = req.user as any;
    const { otherUserId, otherUserName } = req.body;

    if (!otherUserId || !otherUserName) {
      return res.status(400).json({ error: 'otherUserId and otherUserName are required' });
    }

    const conversation = await messagingService.getOrCreateConversation(
      userId,
      otherUserId,
      name,
      otherUserName
    );

    res.json({ conversation });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get conversation by ID
router.get('/conversations/:id', requireAuth, async (req, res) => {
  try {
    const conversation = await messagingService.getConversation(req.params.id);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.json({ conversation });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get all conversations for user
router.get('/conversations', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const conversations = await messagingService.getUserConversations(userId);
    res.json({ conversations });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Send message
router.post('/messages', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name } = req.user as any;
    const { conversationId, content } = req.body;

    if (!conversationId || !content) {
      return res.status(400).json({ error: 'conversationId and content are required' });
    }

    const message = await messagingService.sendMessage({
      conversationId,
      senderId: userId,
      senderName: name,
      content,
    });

    // Emit via Socket.io
    const io = (req.app as any).io;
    if (io) {
      const conversation = await messagingService.getConversation(conversationId);
      if (conversation) {
        // Send to both users in the conversation
        io.to(`user_${conversation.userOneId}`).emit('new_message', message);
        io.to(`user_${conversation.userTwoId}`).emit('new_message', message);
      }
    }

    res.status(201).json({ message });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Mark messages as read
router.put('/conversations/:id/read', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    await messagingService.markMessagesAsRead(req.params.id, userId);
    res.json({ message: 'Messages marked as read' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get unread count
router.get('/unread-count', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const count = await messagingService.getUnreadCount(userId);
    res.json({ count });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
