# FoodieHub

FoodieHub is a MERN food ordering application with a customer storefront, an admin dashboard, and an Express API backed by MongoDB. Customer and admin screens use API data for products, restaurants, orders, and dashboard reporting. Socket.IO is used for live order and notification events.

## Project structure

```text
frontend/   Customer React application (Vite, default port 5173)
admin/      Admin React application (Vite, default port 5174)
backend/    Express API and Socket.IO server (default port 5000)
```

## Current features

### Customer storefront

- Browse products and filter by category; search the menu.
- Browse restaurants by cuisine and search, then view restaurant menus.
- Register, sign in, and use JWT-authenticated account features.
- Add products to a guest cart stored in the browser or sync the guest cart after sign-in.
- Manage a signed-in cart through the API.
- Checkout with delivery details and a selected payment method.
- View order history and delivery status from the profile.
- Receive live order and notification updates through Socket.IO.

### Admin dashboard

- Sign in with an admin account and role-protected API access.
- View dashboard totals, revenue history, order summaries, popular items, and category breakdowns from MongoDB data.
- Create and manage products, including image uploads.
- Create and manage restaurants, menu sections, and menu items.
- View customer orders and update their status.
- Receive live order and notification updates through Socket.IO.

### Backend

- MongoDB models for users, products, restaurants, carts, orders, and notifications.
- JWT authentication and admin authorization middleware.
- REST endpoints for customer and admin workflows.
- Uploaded product image hosting under `/uploads`.
- Socket.IO events for live order and notification updates.

## Planned work

These are useful next steps; they are not currently implemented as complete production features:

- Add automated API and UI tests for authentication, cart, checkout, restaurant menus, and admin CRUD.
- Add payment provider integration and verified payment/webhook handling; checkout currently records the selected payment method but does not integrate a payment gateway.
- Add order cancellation, refund processing, and an auditable status history.
- Add customer review submission and moderation. The storefront testimonial section currently contains presentation sample content.
- Add admin customer management and configurable restaurant opening hours, delivery fees, and availability.
- Add pagination and structured filtering for large product, restaurant, and order lists.
- Add production deployment configuration, environment based API URLs, request validation, rate limiting, and operational logging.
- Review accessibility, responsive behavior, and end-to-end flows across customer and admin applications.

## Requirements

- Node.js 18 or newer
- MongoDB local instance or MongoDB Atlas database

## Configuration

Create `backend/.env` with the values required by the server:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
```

Do not commit real credentials. The frontend and admin API clients currently target `http://localhost:5000/api`; configure those clients for your deployment environment before hosting the apps.

## Run locally

Install dependencies and start each app in a separate terminal:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

```bash
cd admin
npm install
npm run dev
```

The backend health endpoint is `http://localhost:5000/api/health`. Vite may choose another port if its default port is already occupied; use the URL printed in the terminal.

## Create an admin account

Register a user through the customer application, then set that user's `role` to `admin` in MongoDB. Sign in to the admin app with that account. Keep admin role changes restricted to trusted database operators.

## API overview

All endpoints are mounted under `http://localhost:5000/api`.

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | Register an account | Public |
| `POST` | `/auth/login` | Sign in | Public |
| `GET` | `/auth/profile` | Get signed-in profile | User |
| `POST` | `/auth/check-email` | Check email availability | Public |
| `GET` | `/products` | List products; optional `category` query | Public |
| `GET` | `/products/:id` | Get product details | Public |
| `POST` | `/products` | Create product with optional image | Admin |
| `PUT` | `/products/:id` | Update product | Admin |
| `DELETE` | `/products/:id` | Delete product | Admin |
| `GET` | `/restaurants` | List restaurants; optional `cuisine` and `search` queries | Public |
| `GET` | `/restaurants/:id` | Get restaurant and menu | Public |
| `POST`, `PUT`, `DELETE` | `/restaurants/...` | Manage restaurants, menu sections, and menu items | Admin |
| `GET` | `/cart` | Get signed-in user's cart | User |
| `POST` | `/cart/add` | Add item to cart | User |
| `PUT` | `/cart/update` | Change cart quantity | User |
| `DELETE` | `/cart/remove/:productId` | Remove cart item | User |
| `DELETE` | `/cart/clear` | Clear cart | User |
| `POST` | `/orders/place` | Place an order | User |
| `GET` | `/orders/my-orders` | List own orders | User |
| `GET` | `/orders/all` | List all orders | Admin |
| `PUT` | `/orders/status/:id` | Update order status | Admin |
| `GET` | `/admin/dashboard` | Get dashboard statistics | Admin |
| `GET` | `/notifications` | List signed-in user's notifications | User |
| `PUT` | `/notifications/:id/read` | Mark a notification as read | User |
| `PUT` | `/notifications/read-all` | Mark all notifications as read | User |
| `GET` | `/health` | Check API availability | Public |

Authenticated endpoints expect `Authorization: Bearer <token>`.

## Technology

- Customer and admin apps: React, Vite, Tailwind CSS, React Router, Axios
- Customer UI: Framer Motion
- API: Node.js, Express, Mongoose, MongoDB, JWT, Multer
- Live events: Socket.IO
