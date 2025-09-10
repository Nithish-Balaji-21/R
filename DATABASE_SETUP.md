# Database Setup Guide for Smart Ration 360

## Option 1: MongoDB Atlas (Recommended - Cloud Database)

### Steps:
1. **Go to MongoDB Atlas**: https://www.mongodb.com/atlas
2. **Create Free Account** (if you don't have one)
3. **Create a New Cluster**:
   - Choose "Shared" (Free tier)
   - Select a region close to you
   - Cluster name: `smart-ration-cluster`

4. **Create Database User**:
   - Go to "Database Access"
   - Add New Database User
   - Username: `smartration_user`
   - Password: Generate a secure password
   - Built-in Role: `Read and write to any database`

5. **Whitelist IP Address**:
   - Go to "Network Access"
   - Add IP Address: `0.0.0.0/0` (allows all IPs - for development only)

6. **Get Connection String**:
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password

7. **Update Backend .env**:
   ```
   MONGODB_URI=mongodb+srv://smartration_user:<password>@smart-ration-cluster.xxxxx.mongodb.net/smart-ration-360?retryWrites=true&w=majority
   ```

## Option 2: Local MongoDB Installation

### Windows:
1. Download MongoDB from: https://www.mongodb.com/try/download/community
2. Run the installer (choose "Complete" setup)
3. Install MongoDB Compass (GUI tool)
4. Start MongoDB service
5. Use connection string: `mongodb://localhost:27017/smart-ration-360`

### Alternative: MongoDB Docker
```bash
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

## Option 3: Quick Start with In-Memory Database (for testing)

If you want to test immediately without setting up MongoDB, we can use an in-memory database for development.

## Testing the Connection

Once you have MongoDB set up:

1. Update the `MONGODB_URI` in `backend/.env`
2. Start the backend: `cd backend && npm run dev`
3. Look for: `🗄️ MongoDB Connected: <your-connection>`

## Next Steps

After database setup:
1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd .. && npm run dev`
3. Open: http://localhost:8081
4. Use demo credentials to test the system
