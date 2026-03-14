# LogyShip Setup Guide

This guide will help you set up the LogyShip Logistics Management Portal on your local machine.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Python 3.9+** - [Download here](https://www.python.org/)
- **npm** (comes with Node.js) or **yarn**
- **Git** (optional, for cloning)

## Quick Start

### 1. Extract the Project

Extract the `logyship.zip` file to your desired location:

```bash
unzip logyship.zip -d logyship
cd logyship
```

### 2. Backend Setup

#### Create Virtual Environment

```bash
cd backend

# On Windows
python -m venv venv
venv\Scripts\activate

# On macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

#### Install Python Dependencies

```bash
pip install -r requirements.txt
```

#### Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your settings (optional for local development)
```

#### Seed Database with Sample Data

```bash
python seed_data.py
```

This creates:
- 5 sample users (admin, manager, customer, driver)
- 8 dock locations
- 5 trucks in the fleet
- 5 sample shipments
- 2 dock schedules

#### Start the Backend Server

```bash
python app.py
```

The API will be available at `http://localhost:5000`

### 3. Frontend Setup

Open a new terminal window and navigate to the frontend:

```bash
cd logyship  # project root
```

#### Install Node Dependencies

```bash
npm install
```

#### Configure Environment Variables

```bash
# Create .env file
echo "VITE_API_URL=http://localhost:5000/api" > .env
```

#### Start the Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### 4. Access the Application

Open your browser and navigate to:
- **Application**: http://localhost:5173
- **API**: http://localhost:5000/api

## Demo Credentials

Use these accounts to test different roles:

| Role      | Email                    | Password     |
|-----------|--------------------------|--------------|
| Admin     | admin@logyship.com       | admin123     |
| Manager   | manager@logyship.com     | manager123   |
| Customer  | customer@logyship.com    | customer123  |
| Driver    | driver@logyship.com      | driver123    |

## Project Structure

```
logyship/
├── backend/              # Python Flask API
│   ├── app.py           # Main application
│   ├── models/          # Database models
│   ├── routes/          # API endpoints
│   ├── seed_data.py     # Sample data generator
│   ├── requirements.txt # Python dependencies
│   └── .env.example     # Environment template
│
├── src/                 # React frontend
│   ├── components/      # UI components
│   ├── pages/          # Page components
│   ├── contexts/       # React contexts
│   ├── services/       # API services
│   ├── types/          # TypeScript types
│   └── ...
│
├── public/images/       # Static images
├── dist/               # Production build
├── package.json        # Node dependencies
└── README.md          # Documentation
```

## Available Scripts

### Frontend

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run preview   # Preview production build
```

### Backend

```bash
python app.py              # Start Flask server
python seed_data.py        # Seed database with sample data
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Shipments
- `GET /api/shipments/` - List shipments
- `POST /api/shipments/` - Create shipment
- `GET /api/shipments/track/:number` - Public tracking

### Docks
- `GET /api/docks/` - List docks
- `GET /api/docks/schedules` - List schedules
- `POST /api/docks/schedules` - Create schedule

### Analytics
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/realtime` - Real-time metrics

## Troubleshooting

### Port Already in Use

If port 5000 is in use:
```bash
# Kill process on port 5000 (macOS/Linux)
lsof -ti:5000 | xargs kill -9
```

### Database Issues

To reset the database:
```bash
cd backend
rm -f logyship.db  # Delete SQLite database
python seed_data.py # Re-seed with fresh data
```

### CORS Errors

Ensure the backend `.env` has:
```
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

### Node Modules Issues

If you encounter dependency issues:
```bash
rm -rf node_modules package-lock.json
npm install
```

## Production Deployment

### Build Frontend

```bash
npm run build
```

This creates a `dist/` folder with optimized files.

### Backend Production

For production, use Gunicorn:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Environment Variables for Production

Update `.env` with production values:
```
SECRET_KEY=your-secure-secret-key
DATABASE_URL=postgresql://user:pass@localhost/logyship
JWT_SECRET_KEY=your-secure-jwt-secret
FLASK_ENV=production
```

## Support

For issues or questions:
- Check the README.md for detailed documentation
- Review the API documentation at `/api` when backend is running
- Contact: support@logyship.com

## License

MIT License - See LICENSE file for details
