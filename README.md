# Saku Grocery Management System

A comprehensive full-stack web application for managing grocery store operations, built with React (Vite + Tailwind) frontend and Express.js with MySQL backend.

## Features

### Customer Features
- 🛒 **Product Browsing**: Browse products with search, filtering, and pagination
- 🛍️ **Shopping Cart**: Add/remove items, quantity management
- 💳 **M-Pesa Integration**: Secure payments via M-Pesa STK Push
- 📱 **Order Tracking**: Real-time order status updates with auto-refresh
- 👤 **User Management**: Registration, login, profile management
- ⭐ **Feedback System**: Rate and review products and services

### Admin Features
- 📊 **Dashboard**: Sales reports, analytics, and key metrics
- 📦 **Inventory Management**: Add, edit, delete products with image uploads
- 📈 **Sales Analytics**: Daily, weekly, monthly sales reports
- ⚠️ **Low Stock Alerts**: Automated notifications for low inventory
- 👥 **Order Management**: View and update order statuses
- 🖼️ **Image Management**: S3 integration for product images

### Technical Features
- 🔐 **JWT Authentication**: Secure user authentication and authorization
- 🎭 **Role-Based Access**: Customer, staff, and admin roles
- 🔄 **Auto-Refresh**: Real-time updates for orders and inventory
- 📱 **Responsive Design**: Mobile-first design with Tailwind CSS
- 🐳 **Docker Support**: Containerized deployment
- 🧪 **Testing**: Comprehensive test suite with Jest

## Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **AWS SDK** - S3 integration
- **React Hot Toast** - Notifications

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **Multer** - File uploads
- **AWS S3** - Image storage
- **Joi** - Data validation

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **Nginx** - Reverse proxy and static file serving
- **Jest** - Testing framework
- **Supertest** - API testing

## Project Structure

```
saku-grocery-management-system/
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── api.js          # API client
│   │   ├── App.jsx         # Main app component
│   │   └── main.jsx        # Entry point
│   ├── public/             # Static assets
│   ├── package.json
│   ├── Dockerfile
│   └── nginx.conf
├── backend/                 # Express.js backend
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   ├── tests/              # Test files
│   ├── migrations.sql      # Database schema
│   ├── server.js           # Main server file
│   ├── db.js              # Database connection
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml      # Multi-container setup
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- MySQL 8.0+
- AWS S3 bucket (for image uploads)
- M-Pesa API credentials

### Environment Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd saku-grocery-management-system
   ```

2. **Create environment files**
   ```bash
   # Backend environment
   cp backend/.env.example backend/.env
   
   # Update the .env file with your credentials
   ```

3. **Configure environment variables**
   ```bash
   # Database
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=saku_grocery
   
   # JWT
   JWT_SECRET=your_jwt_secret_key
   
   # M-Pesa
   MPESA_CONSUMER_KEY=your_mpesa_key
   MPESA_CONSUMER_SECRET=your_mpesa_secret
   MPESA_SHORTCODE=your_shortcode
   MPESA_PASSKEY=your_passkey
   
   # AWS S3
   AWS_ACCESS_KEY_ID=your_aws_key
   AWS_SECRET_ACCESS_KEY=your_aws_secret
   S3_BUCKET_NAME=your_bucket_name
   ```

### Development Setup

1. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

2. **Or run locally**
   ```bash
   # Backend
   cd backend
   npm install
   npm run dev
   
   # Frontend (in another terminal)
   cd frontend
   npm install
   npm run dev
   ```

3. **Initialize database**
   ```bash
   # The database will be automatically initialized with the migrations.sql file
   # Or run manually:
   mysql -u root -p < backend/migrations.sql
   ```

### Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/health

### Default Admin Credentials
- **Email**: admin@sakugrocery.com
- **Password**: admin123

## API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Product Endpoints
- `GET /api/products` - Get all products (with pagination, search, filters)
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin only)
- `PUT /api/products/:id` - Update product (Admin only)
- `DELETE /api/products/:id` - Delete product (Admin only)

### Order Endpoints
- `POST /api/orders` - Create order
- `GET /api/orders/my-orders` - Get user's orders
- `GET /api/orders/:id` - Get order by ID
- `PATCH /api/orders/:id/status` - Update order status (Admin only)

### Payment Endpoints
- `POST /api/payments/stk-push` - Initiate M-Pesa STK Push
- `POST /api/payments/callback` - M-Pesa callback webhook
- `GET /api/payments/verify/:id` - Verify payment status

### Admin Endpoints
- `GET /api/admin/dashboard-stats` - Get dashboard statistics
- `GET /api/admin/sales-report` - Get sales reports
- `GET /api/admin/low-stock` - Get low stock alerts

## Testing

### Run Tests
```bash
# Backend tests
cd backend
npm test

# Run tests with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Test Coverage
The project includes comprehensive tests for:
- Authentication flows
- Product management
- Order processing
- Payment integration
- Admin functionality

## Deployment

### Production Deployment

1. **Build and deploy with Docker**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

2. **Environment Variables**
   - Set all production environment variables
   - Use production M-Pesa credentials
   - Configure production S3 bucket
   - Set up SSL certificates

3. **Database Migration**
   ```bash
   # Run database migrations
   docker-compose exec backend npm run migrate
   ```

### Deployment Platforms
- **Frontend**: Netlify, Vercel, or any static hosting
- **Backend**: Render, Railway, or any Node.js hosting
- **Database**: AWS RDS, PlanetScale, or any MySQL hosting

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, email support@sakugrocery.com or create an issue in the repository.

## Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Inventory forecasting
- [ ] Multi-store support
- [ ] API rate limiting
- [ ] Caching layer (Redis)
- [ ] Email notifications
- [ ] SMS notifications
- [ ] Barcode scanning
- [ ] Supplier management

---

Built with ❤️ by the Saku Grocery Team