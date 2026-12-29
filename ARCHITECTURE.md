# ECommerce Application Architecture

## Overview
End-to-end eCommerce solution with three main layers:
1. **Admin Module** - Data management UI and MongoDB schemas
2. **API Layer** - REST APIs for mobile client communication
3. **Mobile App** - React Native frontend for end customers

## Architecture Decisions

### 1. Backend (Node.js + TypeScript + MongoDB)
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (strict mode)
- **Database**: MongoDB with Mongoose ODM
- **Architecture**: Layered architecture (config → schemas → controllers → routes → index)
- **Authentication**: JWT-based (to be implemented)
- **API Versioning**: v1 prefix on all endpoints

### 2. MongoDB Schema Design
- **Collections**: Users, Categories, Products, Orders, Reviews, Wishlist, Notifications
- **Design Patterns**:
  - Embedded documents for related data (order items, product specifications)
  - Reference patterns for relational data (user → orders, product → reviews)
  - Indexes for common query patterns (slug, status, price, ratings)
- **Future Enhancements**:
  - Sharding for large product catalogs
  - Change streams for real-time updates
  - Aggregation pipelines for complex reports

### 3. API Layer (REST)
- **Framework**: Express.js
- **Endpoints**: 
  - `/api/v1/admin/*` - Admin operations (CRUD on all entities)
  - `/api/v1/health` - Health check
- **Response Format**: `{ success: boolean, data: ..., message: ..., error: ... }`
- **Error Handling**: Custom ApiError class with status codes
- **Middleware**: CORS, JSON parsing, async handler, error handler

### 4. Admin UI (React + Vite)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development
- **Routing**: react-router-dom
- **Layout**: Sidebar navigation + tab-based content area
- **Views**: Products, Categories, Users, Orders management
- **State**: useState hooks for data fetching

### 5. Mobile App (React Native - Future Task)
- **Framework**: React Native with TypeScript
- **Navigation**: React Navigation
- **State Management**: React Context or Redux (to be decided)
- **Payment Integration**: Apple Pay / Google Pay (to be implemented)
- **Offline Support**: AsyncStorage for basic caching

## Data Flow
```
Admin UI → REST APIs → MongoDB → REST APIs → Mobile App
```

## API Endpoints (Planned)

### Admin Routes
- `GET /api/v1/admin/categories` - List categories
- `POST /api/v1/admin/categories` - Create category
- `PUT /api/v1/admin/categories/:id` - Update category
- `DELETE /api/v1/admin/categories/:id` - Delete category

- `GET /api/v1/admin/products` - List products with pagination/filtering
- `POST /api/v1/admin/products` - Create product
- `PUT /api/v1/admin/products/:id` - Update product
- `DELETE /api/v1/admin/products/:id` - Delete product

- `GET /api/v1/admin/users` - List users
- `POST /api/v1/admin/users` - Create user
- `PUT /api/v1/admin/users/:id` - Update user
- `DELETE /api/v1/admin/users/:id` - Delete user

- `GET /api/v1/admin/orders` - List orders with filtering
- `PATCH /api/v1/admin/orders/:id/status` - Update order status
- `PATCH /api/v1/admin/orders/:id/payment-status` - Update payment status
- `GET /api/v1/admin/orders/stats` - Order statistics

### Health Check
- `GET /api/v1/health` - API status

## Development Phases
1. **Phase 1**: Backend setup (MongoDB schemas, Express server, basic CRUD)
2. **Phase 2**: Admin UI (React components for data management)
3. **Phase 3**: API refinement and error handling
4. **Phase 4**: Mobile app development (React Native)
5. **Phase 5**: Payment integration and production deployment