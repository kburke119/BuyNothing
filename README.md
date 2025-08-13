# BuyNothing - Therapeutic Shopping Simulator

[![Deploy to Replit](https://replit.com/badge/github/yourusername/buynothing)](https://replit.com/@yourusername/buynothing)

> A safe, fun shopping experience for those living with shopping addiction, ADHD, dementia, or anyone aiming to cut back on spending.

BuyNothing is a complete e-commerce simulation that provides the dopamine rush of online shopping without any financial burden. Experience browsing, cart management, checkout, and order tracking - all with fake purchases using our NoBucks reward system.

## 🎯 Mission

BuyNothing serves as a therapeutic alternative to real online shopping, helping users:
- Practice mindful consumption habits
- Experience shopping satisfaction without financial impact
- Build healthy relationships with spending through gamification
- Support cognitive wellness through familiar, engaging interfaces

## ✨ Features

### 🛍️ Complete Shopping Experience
- **1,309 AI-generated products** across 7 categories with authentic branding
- **Rotating catalog system** - 150 active products daily for freshness
- **Smart pricing** with MSRP, sale prices, and clearance items
- **Hot deals** and promotional content
- **Advanced search** across titles, descriptions, and features

### 🎮 Gamified Reward System
- **NoBucks currency** - earn through mindful consumption tasks
- **Daily spin wheel** bonus system with 100-1,000 NoBucks rewards
- **51 reward tasks** worth $1,600+ in total value
- **Spending constraints** - must earn credits to make purchases

### 🔧 Advanced Architecture
- **React + TypeScript** frontend with Wouter routing
- **Express.js** backend with PostgreSQL + Drizzle ORM
- **Cloudinary integration** for optimized image delivery
- **Comprehensive mobile optimization** with responsive design
- **Google Analytics** tracking for engagement insights

### 💳 Realistic Checkout Experience
- **Guest checkout** with minimal required information
- **PayPal integration** for donation support
- **Order tracking** and purchase history
- **PlastiCard** payment simulation

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/buynothing.git
   cd buynothing
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Add your database URL and other required secrets
   ```

4. **Push database schema**
   ```bash
   npm run db:push
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   Open your browser to `http://localhost:5000`

## 🗄️ Database Setup

The application uses PostgreSQL with Drizzle ORM. You'll need:

- **DATABASE_URL** - PostgreSQL connection string (Neon, Supabase, etc.)
- **JWT_SECRET** - Secret key for user authentication

## 🛠️ Development Workflows

### Product Management
- **Enhanced Pipeline**: `./enhanced-update-catalog.sh` - Complete catalog sync
- **Add Categories**: Upload images to Cloudinary, run sync script
- **Price Updates**: `node dev-scripts/reprice.cjs` - Smart pricing system

### Analytics & Monitoring
- **Health Check**: `/api/health` - Database and system status
- **Google Analytics**: Integrated with user engagement tracking
- **Performance**: Optimized image loading and caching

## 🧪 Testing

- **E2E Testing**: Playwright with mobile device emulation
- **Performance**: Lighthouse CI for optimization monitoring
- **Accessibility**: Built-in accessibility testing

## 📱 Mobile Optimization

- Responsive grid layouts for all screen sizes
- Touch-friendly interface with proper target sizes
- iOS safe-area padding and viewport handling
- Reduced motion support for accessibility

## 🎨 Technical Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Vite
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Images**: Cloudinary optimization and delivery
- **State**: Zustand for client state, TanStack Query for server state
- **UI Components**: Radix UI primitives with custom theming

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 💝 Support the Mission

If BuyNothing helps you practice mindful consumption, consider supporting the project:

- ⭐ Star this repository
- 🔗 Share with others who might benefit
- 💰 Donate via the built-in PayPal integration
- 🐛 Report bugs or suggest improvements

## 🔗 Links

- [Live Demo](https://buynothing.replit.app)
- [Documentation](./docs)
- [Chrome Extension](./chrome-extension)
- [Project Status](./replit.md)

---

**Remember**: The goal isn't to never shop, but to shop mindfully. BuyNothing provides a safe space to practice that mindfulness.