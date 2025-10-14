# 🛒 Saku Grocery Management System

A full-stack grocery management system with customer ordering, M-Pesa payments, inventory management, and admin dashboards.

## 🌟 Features

### Customer Features
- 🛍️ Browse products with pagination and search
- 🛒 Shopping cart with real-time updates
- 💳 M-Pesa STK Push payment integration
- 📦 Order tracking with real-time status updates
- ⭐ Order feedback and ratings
- 👤 User authentication and profile management

### Admin Features
- 📊 Comprehensive dashboard with sales analytics
- 📈 Daily/Weekly/Monthly sales reports
- ⚠️ Low stock alerts
- 🏷️ Product CRUD operations
- 📸 Image upload to AWS S3
- 👥 Customer feedback management
- 📋 Order management and status updates

### Technical Features
- 🔐 JWT authentication with role-based access control
- 💾 MySQL database with proper relationships
- 🎨 Beautiful UI with Tailwind CSS
- 📱 Responsive design
- 🐳 Docker containerization
- ✅ Comprehensive backend tests
- 🔄 Auto-refresh for order status (polling every 10s)

## 📁 Project Structure

```
saku-grocery-management/
├── backend/
│   ├── __tests__/           # Jest tests
│   ├── middleware/          # Auth & error handling
│   ├── routes/              # API endpoints
│   ├── db.js                # Database connection
│   ├── server.js            # Express server
│   ├── migrations.sql       # Database schema
│   ├── package.json
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── api.js           # API client
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Docker & Docker Compose (optional)

### Option 1: Docker Compose (Recommended)

1. **Clone the repository**
```bash
git clone <repository-url>
cd saku-grocery-management
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start all services**
```bash
docker-compose up -d
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### Option 2: Manual Setup

#### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your database and API credentials
```

4. **Set up database**
```bash
# Create database and run migrations
mysql -u root -p < migrations.sql
```

5. **Start the server**
```bash
npm start          # Production
npm run dev        # Development with nodemon
```

#### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
cp .env.example .env
# Set VITE_API_URL to your backend URL
```

4. **Start the development server**
```bash
npm run dev
```

5. **Build for production**
```bash
npm run build
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=saku_grocery
JWT_SECRET=your_secret_key
MPESA_CONSUMER_KEY=your_key
MPESA_CONSUMER_SECRET=your_secret
MPESA_SHORTCODE=your_shortcode
MPESA_PASSKEY=your_passkey
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
S3_BUCKET_NAME=your_bucket
```

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

Tests include:
- Authentication (register, login)
- Product CRUD operations
- Order creation and retrieval
- Authorization checks

## 📡 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Products
- `GET /api/products` - Get all products (with pagination)
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (admin/staff)
- `PUT /api/products/:id` - Update product (admin/staff)
- `DELETE /api/products/:id` - Delete product (admin)

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders/my-orders` - Get user's orders
- `GET /api/orders/:id` - Get order details
- `PATCH /api/orders/:id/status` - Update order status

### Payments
- `POST /api/payments/stk-push` - Initiate M-Pesa payment
- `POST /api/payments/callback` - M-Pesa callback (webhook)
- `GET /api/payments/status/:orderId` - Check payment status

### Admin
- `GET /api/admin/sales-summary` - Sales reports
- `GET /api/admin/low-stock` - Low stock alerts
- `GET /api/admin/orders` - All orders
- `GET /api/admin/dashboard-stats` - Dashboard statistics

### Feedback
- `POST /api/feedback` - Submit feedback
- `GET /api/feedback` - Get all feedback (admin)
- `GET /api/feedback/my-feedback` - Get user's feedback

### Uploads
- `POST /api/uploads/image` - Upload image to S3
- `DELETE /api/uploads/image` - Delete image from S3

## 🎨 UI Screenshots

### Customer Interface
- **Home Page**: Product listing with search and pagination
- **Product Details**: Individual product view with add to cart
- **Shopping Cart**: Cart management with quantity updates
- **Checkout**: Order placement with M-Pesa integration
- **My Orders**: Order history with status tracking
- **Order Status**: Detailed order view with progress tracking

### Admin Interface
- **Dashboard**: Sales analytics, statistics, and alerts
- **Product Management**: Create, update, and delete products
- **Order Management**: View and manage all orders
- **Feedback**: View customer ratings and comments

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control (customer, staff, admin)
- Input validation with express-validator
- SQL injection prevention with parameterized queries
- CORS configuration
- Secure S3 uploads

## 📦 Database Schema

### Users Table
- id, name, email, password, phone, role, timestamps

### Products Table
- id, name, description, price, stock, category, image_url, timestamps

### Orders Table
- id, user_id, total_amount, status, payment_status, payment_ref, delivery_address, phone, timestamps

### Order Items Table
- id, order_id, product_id, quantity, price, timestamp

### Feedback Table
- id, order_id, user_id, rating, comment, timestamp

## 🚀 Deployment

### Backend (Render)
1. Connect GitHub repository
2. Set environment variables
3. Deploy from main branch

### Frontend (Netlify)
1. Connect GitHub repository
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Set environment variables

### Database
- Use managed MySQL service (e.g., AWS RDS, PlanetScale)
- Run migrations.sql to set up schema

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- M-Pesa API for payment integration
- AWS S3 for image storage
- All open-source libraries used in this project

## 📧 Support

For support, email support@sakugrocery.com or open an issue in the repository.

---

**Built with ❤️ using React, Express, MySQL, and Tailwind CSS**
