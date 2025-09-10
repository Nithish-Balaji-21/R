# Smart Ration 360 - Professional Real-time Food Distribution System

## 🌟 Overview

Smart Ration 360 is a comprehensive, production-ready government food distribution system built with modern technologies. The system features real-time notifications, professional dashboards, and seamless MongoDB integration.

## 🏗️ Architecture

### Backend (MongoDB + Express.js + Socket.IO)
- **Database**: MongoDB with Mongoose ODM
- **API**: RESTful APIs with Express.js
- **Real-time**: Socket.IO for live updates and notifications
- **Authentication**: JWT-based with role-based access control
- **Security**: Helmet, CORS, rate limiting, and data validation

### Frontend (React + TypeScript + Vite)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development
- **UI Components**: Shadcn/ui with Tailwind CSS
- **State Management**: React Context + React Query
- **Real-time**: Socket.IO client for live updates

## 🚀 Key Features

### 🔐 Authentication & Authorization
- JWT-based authentication with refresh tokens
- Role-based access control (Admin, Distributor, Beneficiary)
- Secure password hashing with bcrypt
- Session management and token refresh

### 📱 Real-time Notifications
- WebSocket connections for instant updates
- Automatic notifications when shops open/close
- Browser push notifications
- Location-based notifications for nearby beneficiaries

### 🏪 Shop Management
- Real-time shop status updates (open/closed)
- Inventory management with low-stock alerts
- Capacity management and booking limits
- Geospatial queries for location-based services

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- MongoDB 6.0+

### Quick Start

1. **Start MongoDB** (locally or use MongoDB Atlas)

2. **Backend Setup:**
   ```bash
   cd backend
   npm install
   npm run dev  # Starts on port 5000
   ```

3. **Frontend Setup:**
   ```bash
   cd ..
   npm install
   npm run dev  # Starts on port 8081
   ```

4. **Access Application:**
   Open [http://localhost:8081](http://localhost:8081)

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | admin123 |
| Distributor | distributor@demo.com | dist123 |
| Beneficiary | beneficiary@demo.com | ben123 |

## 📡 Real-time Features

### Shop Status Updates
When a distributor opens their shop:
1. Real-time status update via WebSocket
2. Automatic notifications to nearby beneficiaries (5km radius)
3. Live dashboard updates across all connected clients
4. Browser push notifications

### Professional Features
- **Real-time Inventory Management**: Live stock updates with alerts
- **Location-based Services**: Geospatial queries for nearby shops
- **Role-based Dashboards**: Customized interfaces for each user type
- **Professional Authentication**: JWT tokens with refresh capability
- **Production-ready**: Built for government deployment standards

## 🎯 Migration Complete: From Supabase to MongoDB

✅ **Removed**: All Supabase dependencies and integrations
✅ **Added**: Professional MongoDB backend with Express.js
✅ **Implemented**: Real-time WebSocket notifications
✅ **Created**: JWT-based authentication system
✅ **Built**: Role-based access control
✅ **Deployed**: Production-ready architecture

The system now operates as a **professional, deployable application** with real-time capabilities suitable for government use.

---

**Built with ❤️ for efficient government food distribution**
