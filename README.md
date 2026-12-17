# Northstar Market — MERN E-Commerce

Responsive React/TypeScript storefront using Axios, with an Express/TypeScript API and MongoDB persistence.

## Setup

Prerequisites: Node.js 20+ and MongoDB.

1. Copy `services/api/.env.example` to `services/api/.env`, then set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Install dependencies with `npm install --prefix services/api` and `npm install --prefix services/web`.
3. Start the API with `npm --prefix services/api run dev`. The command compiles the TypeScript API before starting it on port 5000.
4. Start the frontend with `npm --prefix services/web run dev`.
5. Open `http://localhost:5173`.

Set a unique, long random `JWT_SECRET` before starting the API; it intentionally refuses to start without one. Mongoose initializes collections and indexes from the model schemas during API startup. MongoDB does not use a separate SQL migration tool in this project. The integration checks run against an empty database and do not require or run the optional demo seed script.

## Optional demo data

`npm --prefix services/api run seed` adds demo products and accounts for local exploration without deleting existing users or products. This is separate from schema initialization and was not used for integration verification. Demo accounts are listed by the seed script.

## API routes

- Authentication: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/profile`
- Products: `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- Cart: `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:id`, `DELETE /api/cart/:id`
- Orders: `POST /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders` (admin), `GET /api/orders/:id`, `PUT /api/orders/:id/status` (admin)
- Admin: `GET /api/admin/stats`, `GET /api/admin/users`, `PUT /api/admin/users/:id`, `DELETE /api/admin/users/:id`

Health check: `GET /api/health`

## Validation

- `npm --prefix services/api run build`
- `npm --prefix services/api run smoke` (requires the API and MongoDB at the documented local defaults; uses and drops only `mern_ecommerce_integration_test`)
- `npm --prefix services/web run build`
- `npm --prefix services/web run lint`
