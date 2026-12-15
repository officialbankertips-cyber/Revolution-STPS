# REVOLUTION STPS

International football predictions web app with public free tips, subscriber-only VIP tips, member accounts, admin tools, and multi-method payment requests.

## Stack
- Static responsive web app: HTML, CSS, vanilla JavaScript
- Vercel serverless Node.js API
- MongoDB Atlas
- JWT authentication with bcrypt password hashing
- Optimapay M-Pesa STK Push; Skrill, Binance and Eversend manual settlement workflow

## Deploy to Vercel
1. Create a MongoDB Atlas database and allow Vercel's deployment IP access (or configure Atlas network access appropriately).
2. Push this folder to a private/public GitHub repository.
3. Import the repository into Vercel. Framework preset: Other.
4. Add every variable from `.env.example` in Vercel Project Settings → Environment Variables.
5. Generate a long random `JWT_SECRET` (32+ characters). Never use the sample values.
6. Deploy. Open the site and register your admin account using the exact `ADMIN_EMAIL`. The API assigns the admin role to that account.
7. Add real Optimapay credentials and payment account ID before enabling M-Pesa in production.
8. Add the correct Skrill, Binance Pay and Eversend receiving details. These methods create pending payment claims; an admin must verify settlement before VIP access is activated.

## Important payment notes
- Optimapay credentials remain server-side. The API creates STK Push requests and checks status using the documented `/stkpush.php` and `/status.php` endpoints.
- Optimapay callback endpoint: `POST /api/payments/optimapay-callback`. Configure this URL with your provider if callback registration is available. The app also exposes `/api/payments/status` for authenticated polling.
- Skrill, Binance and Eversend are configured as manual-confirmation methods in this starter because merchant API credentials, checkout URLs, webhook signatures and account-specific integration details were not supplied. Do not treat a screenshot or customer-submitted reference as proof of payment.
- USD prices are configurable placeholders (default $7 weekly / $25 monthly). Confirm your actual international prices before launch.
- This project does not contain live football data feeds. Admins publish and settle tips in the dashboard. Do not advertise predictions as guaranteed wins.

## Admin
Set `ADMIN_EMAIL` before first registration. The first account registered with that exact email receives the admin role. Protect that mailbox and rotate its password after first login.

## Local development
```bash
npm install
cp .env.example .env
# Fill in MongoDB URI and JWT_SECRET
npm run dev
```

## API overview
- `POST /api/auth/register`, `/api/auth/login`
- `GET /api/auth/me`
- `GET /api/tips?type=free|vip`
- `POST /api/tips` (admin)
- `PATCH /api/tips` (admin)
- `POST /api/payments/create`
- `GET /api/payments/status?id=...`
- `POST /api/payments/optimapay-callback`
- `GET /api/admin/overview` (admin)
- `GET /api/admin/payments` (admin)
- `PATCH /api/admin/payments` (admin; approve/reject manual payment)
- `GET/PATCH /api/admin/pricing` (admin)

## Production hardening checklist
- Configure a custom domain and HTTPS.
- Use strong unique credentials and least-privilege MongoDB access.
- Set provider webhook authentication/allowlisting if supported by Optimapay.
- Add rate limiting/WAF rules at the edge, email verification, password reset, privacy policy, terms, and responsible gambling notices.
- Test payment callbacks, duplicate callbacks, expiry, currency rounding, and subscription renewal in provider sandbox before accepting real money.
