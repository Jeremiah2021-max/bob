import express from 'express';
import { bookingsService } from './service.js';

const router = express.Router();

// Middleware to check if user is authenticated
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Listing routes
router.post('/listings', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name, avatarUrl } = req.user as any;

    const listing = await bookingsService.createListing({
      providerId: userId,
      providerName: name,
      providerAvatar: avatarUrl || '',
      ...req.body,
    });

    res.status(201).json({ listing });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/listings', async (req, res) => {
  try {
    const listings = await bookingsService.getListings(req.query as any);
    res.json({ listings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/listings/:id', async (req, res) => {
  try {
    const listing = await bookingsService.getListing(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    res.json({ listing });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/listings/:id', requireAuth, async (req, res) => {
  try {
    const listing = await bookingsService.updateListing(req.params.id, req.body);
    res.json({ listing });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/listings/:id', requireAuth, async (req, res) => {
  try {
    await bookingsService.deleteListing(req.params.id);
    res.json({ message: 'Listing deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Request routes
router.post('/requests', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name, avatarUrl } = req.user as any;

    const request = await bookingsService.createRequest({
      clientId: userId,
      clientName: name,
      clientAvatar: avatarUrl,
      ...req.body,
    });

    res.status(201).json({ request });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/requests', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const requests = await bookingsService.getRequests({
      ...req.query,
      clientId: userId,
    });
    res.json({ requests });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/requests/:id', async (req, res) => {
  try {
    const request = await bookingsService.getRequest(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }
    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/requests/:id/accept', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name } = req.user as any;

    const request = await bookingsService.acceptRequest(req.params.id, userId, name);
    res.json({ request });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Booking routes
router.post('/bookings', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { name } = req.user as any;

    const booking = await bookingsService.createBooking({
      clientId: userId,
      clientName: name,
      ...req.body,
    });

    res.status(201).json({ booking });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/bookings', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const role = (req.query.role as 'client' | 'provider') || 'client';

    const bookings = await bookingsService.getBookings(userId, role);
    res.json({ bookings });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/bookings/:id', async (req, res) => {
  try {
    const booking = await bookingsService.getBooking(req.params.id);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    res.json({ booking });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/bookings/:id/pay', requireAuth, async (req, res) => {
  try {
    const { email } = req.body;
    const booking = await bookingsService.getBooking(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const result = await bookingsService.initiateBookingPayment(
      req.params.id,
      Number(booking.amount),
      email
    );

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Task routes
router.post('/tasks', requireAuth, async (req, res) => {
  try {
    const task = await bookingsService.createTask(req.body);
    res.status(201).json({ task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tasks', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const role = (req.query.role as 'client' | 'worker') || 'client';

    const tasks = await bookingsService.getTasks(userId, role);
    res.json({ tasks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/tasks/:id', async (req, res) => {
  try {
    const task = await bookingsService.getTask(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({ task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/tasks/:id', requireAuth, async (req, res) => {
  try {
    const task = await bookingsService.updateTask(req.params.id, req.body);
    res.json({ task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/tasks/:id/complete', requireAuth, async (req, res) => {
  try {
    const task = await bookingsService.completeTask(req.params.id);
    res.json({ task });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
