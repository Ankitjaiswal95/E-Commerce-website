# Integration Plan

## Backend
- Project: `services/api`
- Run: `npm --prefix services/api run dev`
- Port: `5000`
- Build: `npm --prefix services/api run build`
- Health: `GET /api/health`
- Seed: `npm --prefix services/api run seed`
- Environment: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`

## Frontend
- Project: `services/web`
- Build: `npm --prefix services/web run build`
- Dev: `npm --prefix services/web run dev`
- API seam: `services/web/src/api.ts`
- Mock files: none; the implementation calls the Express REST API directly.

## API Routes
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `GET /api/cart`
- `POST /api/cart/items`
- `PUT /api/cart/items/:itemId`
- `DELETE /api/cart/items/:itemId`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/:id`
- `GET /api/admin/users`
- `PUT /api/admin/users/:id`
- `DELETE /api/admin/users/:id`
- `GET /api/admin/orders`
- `PUT /api/admin/orders/:id/status`

## Database
- Type: MongoDB
- ODM: Mongoose
- Models: `services/api/src/models`
- Migration: Runtime Mongoose schemas; no separate migration tool.
- Seed: `services/api/src/data/seed.ts`
- Environment: `MONGODB_URI`
- Requirement: no additional seed data beyond the documented demo catalog and accounts.

## Shared types
- Frontend: `services/web/src/types.ts`
- Backend: `services/api/src/models`

## Services
- Essential: React storefront, Express API, MongoDB models, authentication, cart, checkout, and admin workflows.
