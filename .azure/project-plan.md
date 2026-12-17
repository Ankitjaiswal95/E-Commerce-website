# MERN E-Commerce Web App

**Status:** Approved
**Created:** 2026-12-16
**Approved:** 2026-12-16
**Approval Method:** User approval form
**Mode:** Local development

## 1. Overview

Build a responsive MERN e-commerce web application for browsing products, managing a shopping cart, placing and tracking orders, and administering products and users.

### Goals
- Provide a polished React storefront for customers.
- Secure authentication and authorization with JWT and bcrypt.
- Persist catalog, cart, order, and account data in MongoDB through Mongoose.
- Provide REST APIs for all customer and administrative workflows.
- Include realistic sample product data and setup documentation.

### Scope
- Customer registration and sign-in.
- Product catalog, search, category filtering, sorting, and product details.
- Cart management and checkout/order creation.
- Customer order history and order status.
- Admin product, order, and user management.
- Responsive desktop and mobile UI.

## 2. Requirements

### Functional Requirements
- **FR-1:** Users can register and sign in securely.
- **FR-2:** Visitors and users can browse, search, filter, and sort products.
- **FR-3:** Users can add, update, and remove cart items.
- **FR-4:** Authenticated users can check out and create an order.
- **FR-5:** Users can view order history and individual order status.
- **FR-6:** Admin users can create, update, and delete products.
- **FR-7:** Admin users can view and update order status.
- **FR-8:** Admin users can view and manage users.
- **FR-9:** The application includes sample product data.
- **FR-10:** Setup and usage instructions are provided in a README.

### Non-Functional Requirements
- Responsive UI for mobile, tablet, and desktop.
- Passwords hashed with bcrypt.
- Protected APIs use signed JWTs.
- API and UI validation for expected request/response data.
- MongoDB accessed through Mongoose schemas.

## 3. Architecture

The application uses a two-service architecture:

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React, TypeScript | Responsive storefront and admin experience |
| Backend | Express, TypeScript | REST API, authentication, authorization, business rules |
| Data | MongoDB, Mongoose | Products, users, carts, and orders |

The frontend communicates with Express REST endpoints over JSON. JWTs are issued at sign-in and sent on protected requests. Mongoose models centralize MongoDB schemas and persistence.

## 4. Implementation

### Frontend Structure
- `src/pages`: Storefront, catalog, product detail, cart, checkout, order history, account, and admin screens.
- `src/components`: Header, navigation, product cards, filters, cart controls, tables, forms, loading, and error states.
- `src/context` or `src/store`: Authentication and cart state.
- `src/services`: REST API client and endpoint wrappers.
- `src/styles`: Responsive design system and theme variables.
- `src/types`: Shared TypeScript interfaces.

### Backend Structure
- `src/models`: Mongoose User, Product, Cart, and Order models.
- `src/routes`: Auth, product, cart, order, and admin routers.
- `src/controllers`: Request handlers and API business logic.
- `src/middleware`: JWT authentication, role authorization, validation, and error handling.
- `src/config`: Environment and MongoDB configuration.
- `src/data`: Sample product seed data.

### Delivery Milestones
1. Scaffold the React and Express projects, environment configuration, and MongoDB connection.
2. Implement Mongoose models and authentication.
3. Implement product and cart APIs and screens.
4. Implement checkout, orders, order history, and order status.
5. Implement admin product, order, and user workflows.
6. Add seed data, responsive styling, validation, tests, and README.

## 5. Azure Resources

No Azure resources are required for the requested local MERN implementation. MongoDB is the application datastore and will use the user's configured MongoDB connection; an Azure-hosted database or hosting deployment is not inferred without a deployment requirement.

## 6. Design System & UI

**Component Library:** Fluent UI v9

- Use a cohesive storefront layout with clear typography, spacing, cards, and restrained e-commerce imagery.
- Use Fluent UI v9 primitives for buttons, inputs, dialogs, menus, tables, alerts, and navigation.
- Primary palette: warm neutral surfaces, dark text, and a strong primary accent.
- Desktop: multi-column catalog and persistent navigation/header.
- Tablet: two-column or adaptive catalog grids.
- Mobile: single-column catalog, collapsible navigation, stacked checkout fields, and touch-friendly controls.
- Include loading, empty, validation, success, and error states.

### Key Screens
- Home/catalog
- Product detail
- Cart
- Checkout
- Sign in/register
- Order history and order detail
- Admin dashboard
- Admin products
- Admin orders
- Admin users

## 7. API Endpoints

| Area | Methods and routes |
|---|---|
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Products | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` |
| Cart | `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/:itemId`, `DELETE /api/cart/items/:itemId` |
| Orders | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id` |
| Admin | `GET /api/admin/users`, `PUT /api/admin/users/:id`, `DELETE /api/admin/users/:id`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status` |

The exact response shapes and validation rules are implemented consistently across customer and admin endpoints.

## 8. Data Model

### User
- name, email, password hash, role (`customer` or `admin`), timestamps.

### Product
- name, description, price, category, stock, image URL, timestamps.

### Cart
- user reference, items with product reference, quantity, and timestamps.

### Order
- user reference, order items, quantities and prices at purchase time, shipping address, payment status, order status, total, timestamps.

Mongoose indexes cover common product and order lookups, including product name/category and user/order references.

## 9. Security

- Hash passwords with bcrypt and never store or return plaintext passwords.
- Use short-lived signed JWT access tokens and validate them on protected routes.
- Restrict admin routes with role-based authorization middleware.
- Validate request bodies and reject invalid object identifiers.
- Configure CORS and environment variables; never commit secrets.
- Use HTTPS in deployed environments.

## 10. Testing

- Backend unit tests for authentication, authorization, validation, and order calculations.
- Backend integration tests for product, cart, order, and admin routes.
- Frontend component and interaction tests for forms, catalog filtering, cart, and checkout.
- End-to-end smoke tests for registration/login, catalog browsing, cart, checkout, order history, and admin updates.
- Seed script verification and README setup instructions.

## 11. Deployment

For the initial implementation, run the React app locally and the Express API locally, with MongoDB configured through environment variables. Production deployment targets are not selected unless the user supplies hosting requirements.
