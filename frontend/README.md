# Saku Grocery Frontend

React + Vite + Tailwind CSS frontend application.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Set VITE_API_URL to your backend URL
```

3. Start development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Project Structure

```
src/
├── components/      # Reusable components
│   ├── NavBar.jsx
│   └── ProductCard.jsx
├── pages/          # Page components
│   ├── Home.jsx
│   ├── Product.jsx
│   ├── Cart.jsx
│   ├── Checkout.jsx
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── MyOrders.jsx
│   ├── OrderStatus.jsx
│   └── AdminDashboard.jsx
├── api.js          # API client
├── App.jsx         # Main app
└── main.jsx        # Entry point
```

## Features

- Product browsing with pagination
- Shopping cart
- User authentication
- Order management
- M-Pesa payments
- Admin dashboard
- Responsive design

## Technologies

- React 18
- Vite
- Tailwind CSS
- React Router
- Axios
