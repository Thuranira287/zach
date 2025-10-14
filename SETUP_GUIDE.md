# 🚀 Saku Grocery Setup Guide

This guide will help you set up the Saku Grocery Management System on your local machine or deploy it to production.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **MySQL** (v8.0 or higher) - [Download](https://dev.mysql.com/downloads/)
- **Git** - [Download](https://git-scm.com/)
- **Docker & Docker Compose** (optional, for containerized deployment)

## 🏁 Quick Start (Development)

### Step 1: Clone the Repository

```bash
git clone <your-repository-url>
cd saku-grocery-management
```

### Step 2: Set Up MySQL Database

1. **Create the database:**
```bash
mysql -u root -p
```

2. **In MySQL prompt, run:**
```sql
CREATE DATABASE saku_grocery;
EXIT;
```

3. **Import the schema:**
```bash
mysql -u root -p saku_grocery < backend/migrations.sql
```

### Step 3: Backend Setup

1. **Navigate to backend directory:**
```bash
cd backend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Create environment file:**
```bash
cp .env.example .env
```

4. **Edit `.env` file with your configuration:**
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=saku_grocery
DB_PORT=3306
JWT_SECRET=your_super_secret_key_min_32_characters_long
FRONTEND_URL=http://localhost:5173
```

5. **Start the backend server:**
```bash
npm run dev
```

Backend should now be running on `http://localhost:5000`

### Step 4: Frontend Setup

1. **Open a new terminal and navigate to frontend directory:**
```bash
cd frontend
```

2. **Install dependencies:**
```bash
npm install
```

3. **Create environment file:**
```bash
cp .env.example .env
```

4. **Edit `.env` file:**
```env
VITE_API_URL=http://localhost:5000/api
```

5. **Start the development server:**
```bash
npm run dev
```

Frontend should now be running on `http://localhost:5173`

### Step 5: Test the Application

1. **Open your browser and go to:** `http://localhost:5173`
2. **Create an account** by clicking "Sign Up"
3. **Browse products** on the home page
4. **Add items to cart** and test checkout flow

### Default Admin Login

The migrations.sql file includes a default admin user:
- **Email:** `admin@sakugrocery.com`
- **Password:** `admin123` (Note: You'll need to hash this properly in production)

## 🐳 Docker Setup (Alternative)

If you prefer using Docker:

### Step 1: Set Up Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### Step 2: Build and Start Containers

```bash
docker-compose up -d
```

This will start:
- MySQL database on port 3306
- Backend API on port 5000
- Frontend on port 3000

### Step 3: Access Application

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`

### Stop Containers

```bash
docker-compose down
```

## 🔧 M-Pesa Integration Setup

To enable M-Pesa payments, you need M-Pesa API credentials:

### Step 1: Register for M-Pesa Daraja API

1. Go to [Safaricom Daraja Portal](https://developer.safaricom.co.ke/)
2. Create an account and login
3. Create a new app to get credentials

### Step 2: Configure M-Pesa Credentials

Add these to your backend `.env` file:

```env
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_SHORTCODE=your_business_shortcode
MPESA_PASSKEY=your_passkey
MPESA_CALLBACK_URL=https://your-domain.com/api/payments/callback
```

**Note:** For development, use M-Pesa Sandbox credentials.

### Step 3: Set Up Callback URL

For M-Pesa callbacks to work, your backend must be publicly accessible:

1. **For local development:** Use ngrok or similar service
```bash
ngrok http 5000
# Use the ngrok URL for MPESA_CALLBACK_URL
```

2. **For production:** Use your actual domain

## ☁️ AWS S3 Setup (Image Uploads)

### Step 1: Create AWS Account

1. Go to [AWS Console](https://aws.amazon.com/)
2. Create an account and login

### Step 2: Create S3 Bucket

1. Navigate to S3 service
2. Create a new bucket (e.g., `saku-grocery-images`)
3. Enable public read access for product images
4. Configure CORS:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": []
  }
]
```

### Step 3: Create IAM User

1. Navigate to IAM service
2. Create new user with programmatic access
3. Attach policy: `AmazonS3FullAccess`
4. Save the Access Key ID and Secret Access Key

### Step 4: Configure Backend

Add to backend `.env`:

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
S3_BUCKET_NAME=saku-grocery-images
```

## 🧪 Running Tests

### Backend Tests

```bash
cd backend
npm test
```

### Test Coverage

```bash
npm test -- --coverage
```

## 📦 Production Deployment

### Backend Deployment (Render)

1. **Create account on [Render](https://render.com/)**
2. **Create new Web Service:**
   - Connect your GitHub repository
   - Select `backend` directory
   - Build command: `npm install`
   - Start command: `npm start`
   
3. **Set Environment Variables:**
   - Add all variables from `.env.example`
   - Use production database URL
   - Set `NODE_ENV=production`

4. **Deploy**

### Frontend Deployment (Netlify)

1. **Create account on [Netlify](https://www.netlify.com/)**
2. **Create new site:**
   - Connect your GitHub repository
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `dist`

3. **Set Environment Variables:**
   - `VITE_API_URL`: Your backend API URL

4. **Deploy**

### Database (Production)

**Option 1: AWS RDS**
1. Create MySQL instance on AWS RDS
2. Import schema using migrations.sql
3. Update backend environment variables

**Option 2: PlanetScale**
1. Create account on [PlanetScale](https://planetscale.com/)
2. Create new database
3. Use connection string in backend

**Option 3: Railway**
1. Create account on [Railway](https://railway.app/)
2. Add MySQL service
3. Connect to backend

## 🔍 Troubleshooting

### Backend won't start

**Error: Cannot connect to database**
- Check MySQL is running: `mysql -u root -p`
- Verify database credentials in `.env`
- Ensure database exists: `SHOW DATABASES;`

**Error: Port already in use**
- Change PORT in `.env` to different number
- Kill process using port: `lsof -ti:5000 | xargs kill`

### Frontend won't start

**Error: Cannot find module**
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`

**Error: API calls failing**
- Check backend is running on correct port
- Verify `VITE_API_URL` in frontend `.env`
- Check CORS configuration in backend

### M-Pesa not working

- Verify credentials are correct
- Check callback URL is publicly accessible
- Use ngrok for local testing
- Check M-Pesa sandbox status

### Docker issues

**Containers won't start**
- Check Docker is running: `docker ps`
- View logs: `docker-compose logs`
- Rebuild: `docker-compose up --build`

**Database connection failed**
- Wait for DB to initialize (can take 30-60 seconds)
- Check logs: `docker-compose logs db`

## 📞 Support

If you encounter issues:

1. **Check the logs:**
   - Backend: Console output
   - Frontend: Browser console
   - Docker: `docker-compose logs`

2. **Common Solutions:**
   - Clear browser cache
   - Delete `node_modules` and reinstall
   - Restart services
   - Check environment variables

3. **Get Help:**
   - Create an issue on GitHub
   - Check existing issues for solutions
   - Contact support team

## 🎉 Next Steps

After successful setup:

1. ✅ Test user registration and login
2. ✅ Browse and search products
3. ✅ Add products to cart
4. ✅ Test checkout flow
5. ✅ Test M-Pesa payment (sandbox)
6. ✅ Access admin dashboard
7. ✅ Create new products
8. ✅ Upload product images
9. ✅ View sales reports

## 🔐 Security Checklist (Production)

Before deploying to production:

- [ ] Change default admin password
- [ ] Use strong JWT_SECRET (min 32 characters)
- [ ] Enable HTTPS
- [ ] Configure CORS properly
- [ ] Use environment variables (never commit .env)
- [ ] Enable database backups
- [ ] Set up monitoring and logging
- [ ] Configure rate limiting
- [ ] Review and update dependencies
- [ ] Enable SQL query logging (for debugging)

---

**Need more help?** Check the main [README.md](README.md) for detailed documentation.
