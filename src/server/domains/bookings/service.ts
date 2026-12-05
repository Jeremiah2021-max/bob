import { prisma } from '../../../lib/db.js';
import axios from 'axios';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || '';

export class BookingsService {
  // Create a new listing
  async createListing(data: {
    providerId: string;
    providerName: string;
    providerAvatar: string;
    title: string;
    description: string;
    price: number;
    category: string;
    tags: string[];
  }) {
    return prisma.listing.create({
      data,
    });
  }

  // Get all listings
  async getListings(filters?: { category?: string; status?: string }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.status) where.status = filters.status;

    return prisma.listing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get listing by ID
  async getListing(id: string) {
    return prisma.listing.findUnique({
      where: { id },
    });
  }

  // Update listing
  async updateListing(id: string, data: any) {
    return prisma.listing.update({
      where: { id },
      data,
    });
  }

  // Delete listing
  async deleteListing(id: string) {
    return prisma.listing.delete({
      where: { id },
    });
  }

  // Create a new request
  async createRequest(data: {
    clientId: string;
    clientName: string;
    clientAvatar?: string;
    title: string;
    description: string;
    budget: number;
    category: string;
  }) {
    return prisma.request.create({
      data,
    });
  }

  // Get all requests
  async getRequests(filters?: { status?: string; clientId?: string; workerId?: string }) {
    const where: any = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.clientId) where.clientId = filters.clientId;
    if (filters?.workerId) where.workerId = filters.workerId;

    return prisma.request.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get request by ID
  async getRequest(id: string) {
    return prisma.request.findUnique({
      where: { id },
      include: {
        tasks: true,
      },
    });
  }

  // Update request
  async updateRequest(id: string, data: any) {
    return prisma.request.update({
      where: { id },
      data,
    });
  }

  // Accept a request (become worker)
  async acceptRequest(requestId: string, workerId: string, workerName: string) {
    return prisma.request.update({
      where: { id: requestId },
      data: {
        workerId,
        workerName,
        status: 'IN_PROGRESS',
      },
    });
  }

  // Create a booking
  async createBooking(data: {
    listingId: string;
    clientId: string;
    clientName: string;
    providerId: string;
    providerName: string;
    amount: number;
    paymentMethod: string;
    idempotencyKey: string;
  }) {
    const listing = await prisma.listing.findUnique({
      where: { id: data.listingId },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    return prisma.booking.create({
      data: {
        listingId: data.listingId,
        clientId: data.clientId,
        clientName: data.clientName,
        providerId: data.providerId,
        providerName: data.providerName,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        idempotencyKey: data.idempotencyKey,
      },
    });
  }

  // Get bookings for a user
  async getBookings(userId: string, role: 'client' | 'provider') {
    const where = role === 'client' ? { clientId: userId } : { providerId: userId };

    return prisma.booking.findMany({
      where,
      include: {
        listing: true,
        task: true,
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  // Get booking by ID
  async getBooking(id: string) {
    return prisma.booking.findUnique({
      where: { id },
      include: {
        listing: true,
        task: true,
      },
    });
  }

  // Update booking
  async updateBooking(id: string, data: any) {
    return prisma.booking.update({
      where: { id },
      data,
    });
  }

  // Create a task
  async createTask(data: {
    requestId?: string;
    bookingId?: string;
    clientId: string;
    workerId: string;
    clientName: string;
    workerName: string;
    title: string;
    description: string;
    amount: number;
  }) {
    // Task.requestId is required in schema — fall back to a placeholder if not provided
    const requestId = data.requestId || data.bookingId || 'manual';
    return prisma.task.create({
      data: {
        requestId,
        bookingId: data.bookingId,
        clientId: data.clientId,
        workerId: data.workerId,
        clientName: data.clientName,
        workerName: data.workerName,
        title: data.title,
        description: data.description,
        amount: data.amount,
      },
    });
  }

  // Get tasks for a user
  async getTasks(userId: string, role: 'client' | 'worker') {
    const where = role === 'client' ? { clientId: userId } : { workerId: userId };

    return prisma.task.findMany({
      where,
      include: {
        request: true,
        booking: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get task by ID
  async getTask(id: string) {
    return prisma.task.findUnique({
      where: { id },
      include: {
        request: true,
        booking: true,
      },
    });
  }

  // Update task
  async updateTask(id: string, data: any) {
    return prisma.task.update({
      where: { id },
      data,
    });
  }

  // Complete a task
  async completeTask(taskId: string) {
    return prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'COMPLETED',
        escrowStatus: 'HELD',
      },
    });
  }

  // Initiate payment for booking via Paystack
  async initiateBookingPayment(bookingId: string, amount: number, email: string) {
    const amountInKobo = Math.round(amount * 100); // Convert to kobo

    try {
      const response = await axios.post(
        'https://api.paystack.co/transaction/initialize',
        {
          amount: amountInKobo,
          email,
          metadata: { bookingId },
        },
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const { data } = response.data;

      // Update booking with payment reference
      await prisma.booking.update({
        where: { id: bookingId },
        data: {
          paymentStatus: 'INITIATING',
        },
      });

      return {
        success: true,
        authorizationUrl: data.authorization_url,
        reference: data.reference,
      };
    } catch (error: any) {
      console.error('Paystack payment error:', error.response?.data || error.message);
      throw new Error('Failed to initiate payment');
    }
  }

  // Handle successful payment webhook
  async handlePaymentSuccess(reference: string, bookingId: string) {
    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentStatus: 'SUCCESS',
        status: 'CONFIRMED',
        escrowStatus: 'HELD',
      },
    });

    // Create task if booking has no task
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { listing: true },
    });

    if (booking && !booking.bookingId) {
      await prisma.task.create({
        data: {
          requestId: bookingId, // use bookingId as a stand-in reference
          bookingId,
          clientId: booking.clientId,
          workerId: booking.providerId,
          clientName: booking.clientName,
          workerName: booking.providerName,
          title: booking.listing?.title || 'Service',
          description: booking.listing?.description || '',
          amount: booking.amount,
          status: 'PENDING',
          escrowStatus: 'HELD',
        },
      });
    }

    return { success: true };
  }
}

export const bookingsService = new BookingsService();
