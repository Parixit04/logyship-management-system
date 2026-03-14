# LogyShip - Logistics Management Portal

![LogyShip Banner](./public/images/hero-logistics.jpg)

LogyShip is a modern, full-stack logistics management portal designed to streamline inbound truckloads, dock scheduling, and real-time shipment analytics. The system automates dock slot allocation to reduce congestion and truck waiting time while providing real-time visibility into shipment status and dock utilization.

## Features

### Core Functionality
- **Smart Dock Scheduling** - Automated slot allocation reduces congestion and waiting times by up to 60%
- **Real-Time Shipment Tracking** - GPS integration with automated status updates
- **Advanced Analytics** - Data-driven insights for optimizing operations
- **Role-Based Access Control** - Secure operations for customers, logistics managers, and administrators
- **Fleet Management** - Track and manage your entire truck fleet

### Key Benefits
- Reduce truck waiting times
- Optimize dock utilization
- Improve on-time delivery rates
- Enhanced transparency and visibility
- Data-driven decision making

## Tech Stack

### Frontend
- **React 18** - Modern UI library
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - Beautiful UI components
- **GSAP** - Smooth animations and transitions
- **Recharts** - Interactive data visualization
- **Framer Motion** - React animation library

### Backend
- **Python Flask** - Lightweight web framework
- **SQLAlchemy** - ORM for database operations
- **Flask-JWT-Extended** - JWT authentication
- **Flask-CORS** - Cross-origin resource sharing
- **SQLite/PostgreSQL** - Database options

## Project Structure

```
logyship/
├── backend/                 # Python Flask API
│   ├── app.py              # Main application entry
│   ├── models/             # Database models
│   │   ├── user.py
│   │   ├── shipment.py
│   │   ├── dock.py
│   │   └── truck.py
│   ├── routes/             # API routes
│   │   ├── auth.py
│   │   ├── shipments.py
│   │   ├── docks.py
│   │   ├── trucks.py
│   │   ├── analytics.py
│   │   └── users.py
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Environment variables template
│
├── src/                    # React frontend
│   ├── components/         # Reusable components
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── StatCard.tsx
│   │   └── charts/
│   ├── pages/              # Page components
│   │   ├── LandingPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── Dashboard.tsx
│   │   ├── ShipmentsPage.tsx
│   │   ├── DocksPage.tsx
│   │   ├── TrucksPage.tsx
│   │   ├── AnalyticsPage.tsx
│   │   ├── UsersPage.tsx
│   │   └── SettingsPage.tsx
│   ├── contexts/           # React contexts
│   │   └── AuthContext.tsx
│   ├── services/           # API services
│   │   └── api.ts
│   ├── types/              # TypeScript types
│   │   └── index.ts
│   ├── App.tsx
│   └── main.tsx
│
├── public/                 # Static assets
│   └── images/
│
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Quick Start

### Prerequisites
- Node.js 18+ 
- Python 3.9+
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
```

3. Activate the virtual environment:
```bash
# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

4. Install dependencies:
```bash
pip install -r requirements.txt
```

5. Create environment file:
```bash
cp .env.example .env
```

6. Run the Flask application:
```bash
python app.py
```

The backend API will be available at `http://localhost:5000`

### Frontend Setup

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
echo "VITE_API_URL=http://localhost:5000/api" > .env
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### Demo Credentials

| Role      | Email                    | Password     |
|-----------|--------------------------|--------------|
| Admin     | admin@logyship.com       | admin123     |
| Manager   | manager@logyship.com     | manager123   |
| Customer  | customer@logyship.com    | customer123  |
| Driver    | driver@logyship.com      | driver123    |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/me` - Update profile
- `POST /api/auth/change-password` - Change password

### Shipments
- `GET /api/shipments/` - List shipments
- `POST /api/shipments/` - Create shipment
- `GET /api/shipments/:id` - Get shipment details
- `PUT /api/shipments/:id` - Update shipment
- `PATCH /api/shipments/:id/status` - Update status
- `GET /api/shipments/track/:number` - Public tracking

### Docks
- `GET /api/docks/` - List docks
- `POST /api/docks/` - Create dock
- `GET /api/docks/:id` - Get dock details
- `GET /api/docks/:id/availability` - Check availability
- `GET /api/docks/schedules` - List schedules
- `POST /api/docks/schedules` - Create schedule

### Trucks
- `GET /api/trucks/` - List trucks
- `POST /api/trucks/` - Create truck
- `PUT /api/trucks/:id/location` - Update location
- `POST /api/trucks/:id/assign-driver` - Assign driver

### Analytics
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/shipments/trend` - Shipment trends
- `GET /api/analytics/performance` - Performance metrics
- `GET /api/analytics/realtime` - Real-time data

## Environment Variables

### Backend (.env)
```
SECRET_KEY=your-secret-key
DATABASE_URL=sqlite:///logyship.db
JWT_SECRET_KEY=your-jwt-secret
FLASK_ENV=development
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## Building for Production

### Frontend Build
```bash
npm run build
```

The built files will be in the `dist/` directory.

### Backend Deployment
For production deployment, consider using:
- Gunicorn as the WSGI server
- PostgreSQL as the database
- Redis for caching
- Docker for containerization

## Screenshots

![Dashboard](./public/images/analytics-bg.jpg)
*Real-time analytics dashboard*

![Dock Scheduling](./public/images/dock-scheduling.jpg)
*Smart dock scheduling interface*

![Global Tracking](./public/images/tracking-visual.jpg)
*Global shipment tracking visualization*

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, email support@logyship.com or join our Slack channel.

---

Built with ❤️ by the LogyShip Team
