# Bob - Campus Peer-to-Peer Service Marketplace 🧺🎓🛵

**Bob** is a highly polished, responsive peer-to-peer campus marketplace designed specifically for university students to outsource and deliver peer services securely. Engineered with React 19, TypeScript, and Tailwind CSS v4, this application empowers students to hire peer help for laundry, academic tutoring, moving errands, and food deliveries while maintaining complete control over payments and profile parameters.

---

## 🎨 Visual Identity & Key Aesthetics

The design of **Bob** is anchored on a modern **Swiss Slate & Royal Blue** theme, characterized by:
- **Tailored Negative Space**: Giving the UI a spacious, distraction-free breathing room.
- **Space Grotesk & Inter Typography**: Bold, tech-forward headings paired with clean, highly legible body text.
- **Vibrant Accent Colorways**: High-contrast system states—emerald for success payouts, amber for urgent tasks, and royal blue for primary triggers.
- **Responsive Navigation**: Transitions seamlessly from a desktop-optimized AppBar layout to a mobile bottom navigation bar with live indicator badges.

---

## 💻 Implemented Core Views

1. **Marketplace Home (`MarketScreen.tsx`)**
   - **Interactive Campus Search**: Dynamic search filtering with campus location selectors.
   - **Hero Request Banner**: High-impact CTA to post a student gig request or register a service.
   - **Category Chips Selection**: Horizontal categories carousel (Laundry, Academics, Errands, Deliveries).
   - **Double-Sided Feed Toggle**: Switch between available peer-provided services and active student gig requests.
   - **Top Providers Leaderboard**: Showcases top-rated student workers with verified badges.

2. **Worker Gigs Dashboard (`GigsScreen.tsx`)**
   - **Earnings Telemetry Widget**: Displays weekly earnings with dynamic percentage growth indicators.
   - **Active Current Tasks Tracker**: Side-bordered tracking cards to view, coordinate, or mark active tasks as Completed.
   - **Opportunities Board**: Direct application interface to view active campus requests and apply to work.

3. **Message Center & Direct Messaging (`InboxScreen.tsx`)**
   - **Multi-Threaded Chat Index**: Segmented filters to view unread deal coordinations.
   - **Live Chat Rooms**: Real-time simulated typing states and automated helper replies.
   - **Transaction Coordinates Widget**: In-chat visual card displaying scheduled pickup locations and delivery deadlines.

4. **Student Profile Console (`ProfileScreen.tsx`)**
   - **Interactive Role Switcher**: Quick Client-to-Worker role toggle that updates the active layout and telemetry states.
   - **Personal Parameters Editor**: Inline tools to modify name, major, and student year.
   - **Local Payments Registry**: Setup panel to add and default MTN Mobile Money wallets or campus debit cards.

5. **Dispute & Moderation Overview (`AdminScreen.tsx`)**
   - **Platform Telemetry Overview**: Displays aggregate user counts, active gigs, and platform revenue trends.
   - **Dynamic SVG Area Chart**: Custom animated platform revenue metrics representation.
   - **Tabular Dispute Resolution Feed**: Moderation log with interactive resolution buttons to dismiss academic violations or settle payment claims.

---

## ⚙️ Interactive Wizards & Transacting Flows

- **Post a Request (`PostRequestModal.tsx`)**: A step-by-step wizard (Specs details, interactive map-based campus location picker, and publishing checklist).
- **Post a Service (`PostServiceModal.tsx`)**: Quick creation form for worker listings, including fixed/hourly pricing and weekdays/weekends availability matrices.
- **Checkout Payment Panel (`CheckoutModal.tsx`)**: Security panel displaying contact sharing permissions, Ghana Mobile Money provider selections (MTN MoMo, Telecel Cash), and 2.5% platform fee calculations.
- **Booking Confirmed Panel (`BookingConfirmedModal.tsx`)**: Immersive success screen with transactional reference copy utilities, direct WhatsApp/Call triggers, next-step checklist guides, and dynamic falling canvas confetti.

---

## � Payment, Escrow, Refund, and Payout Flow

The app is designed around a secure escrow wallet model for Ghanaian Mobile Money transactions. This is the exact flow used in the platform:

1. Customer deposits funds via Mobile Money into the wallet.
2. A custom request or gig purchase holds the funds in escrow.
3. The admin can approve pending wallet transfers and cash-outs.
4. If a cancellation occurs, the client receives 95% back and the platform keeps 5%.
5. After job confirmation, the worker receives 95% and the platform keeps 5%.
6. Large transfers and cash-outs are reviewed by the admin before disbursement.

### Wallet and admin API endpoints

- POST `/api/wallet/deposit` — initialize wallet deposit
- POST `/api/wallet/withdraw` — request cash-out and queue admin approval
- GET `/api/wallet/search-recipient` — find a peer recipient by name, email, or student ID
- POST `/api/wallet/transfer` — send wallet-to-wallet transfer
- POST `/api/admin/approve-transaction` — approve a pending deposit, transfer, or cash-out
- POST `/api/admin/reject-transaction` — reject and refund a pending transaction
- POST `/api/requests/initiate` — create a custom request with escrow funding
- POST `/api/bookings/initiate` — start a booking and secure payment

> Worker payout is not triggered by a standalone public API route; it is executed from the admin payout workflow after work completion and confirmation, updating `tasks`, `requests`, and wallet balances in Firestore.

## �🚀 Local Installation & Running Guide

To run the Bob Campus Marketplace locally, execute:

```bash
# 1. Install dependencies
npm install

# 2. Run the local development server (binds to http://localhost:3000)
npm run dev

# 3. Create a production build
npm run build
```

## 🔐 Firebase Setup (Google Sign-In)

Follow these steps to connect the app to your Firebase project and enable Google Sign-In:

1. Create a Firebase project at https://console.firebase.google.com and add a Web App.
2. In **Authentication → Sign-in method**, enable **Google** and optionally configure the project support email.
3. In **Authentication → Settings**, add your development hosts to **Authorized domains** (e.g. `localhost`, `127.0.0.1`).
4. Provide your web app config to the app in one of two ways:
   - Edit `firebase-applet-config.json` in the project root and paste the keys from the Firebase console.
   - Or set the following environment variables (client-side values must be prefixed with `VITE_`) in a `.env` file:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...
```

5. Run the dev server:

```bash
npm run dev
```

Notes:
- The app already includes Google Sign-In wiring in `src/lib/firebase.ts` and the UI button in `src/components/AuthScreen.tsx`.
- If you prefer redirect-based authentication (default in this app), Google Sign-In will redirect you during login; make sure your `APP_URL` (or `localhost`) is listed as an authorized domain.
- For production, keep secret keys out of source control and use your hosting provider's secret management or CI environment variables.

---

## 📂 File Directory Mapping

```
├── .gitignore
├── metadata.json
├── package.json
├── README.md                <-- Project documentation
├── index.html
├── src/
│   ├── main.tsx
│   ├── App.tsx              <-- Master state coordinator
│   ├── types.ts             <-- Data structures & mock items
│   ├── index.css            <-- Font imports, custom keyframes & Tailwind v4 themes
│   └── components/
│       ├── Navigation.tsx
│       ├── MarketScreen.tsx
│       ├── GigsScreen.tsx
│       ├── InboxScreen.tsx
│       ├── ProfileScreen.tsx
│       ├── AdminScreen.tsx
│       ├── AuthScreen.tsx
│       ├── PostRequestModal.tsx
│       ├── PostServiceModal.tsx
│       ├── CheckoutModal.tsx
│       └── BookingConfirmedModal.tsx
```
