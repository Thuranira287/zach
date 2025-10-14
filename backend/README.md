# Saku Grocery Backend API

Express.js REST API with MySQL database.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up database:
```bash
mysql -u root -p < migrations.sql
```

4. Start server:
```bash
npm start          # Production
npm run dev        # Development
npm test           # Run tests
```

## API Endpoints

See main README for full API documentation.

## Environment Variables

Required variables:
- `PORT` - Server port (default: 5000)
- `DB_HOST` - MySQL host
- `DB_USER` - MySQL username
- `DB_PASSWORD` - MySQL password
- `DB_NAME` - Database name
- `JWT_SECRET` - Secret for JWT tokens
- `MPESA_*` - M-Pesa API credentials
- `AWS_*` - AWS S3 credentials

## Testing

```bash
npm test
```

Tests cover:
- Authentication endpoints
- Product CRUD operations
- Order management
- Authorization checks
