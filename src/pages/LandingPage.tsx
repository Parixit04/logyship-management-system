import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Truck,
  Package,
  Clock,
  BarChart3,
  Shield,
  Zap,
  MapPin,
  Calendar,
  ChevronRight,
  Menu,
  X,
  ArrowRight,
  CheckCircle,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const howItWorksRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero animations
      gsap.from('.hero-title', {
        opacity: 0,
        y: 50,
        duration: 1,
        ease: 'power3.out',
      });
      gsap.from('.hero-subtitle', {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.2,
        ease: 'power3.out',
      });
      gsap.from('.hero-buttons', {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.4,
        ease: 'power3.out',
      });
      gsap.from('.hero-image', {
        opacity: 0,
        scale: 0.95,
        duration: 1.2,
        delay: 0.3,
        ease: 'power3.out',
      });

      // Features animation
      gsap.from('.feature-card', {
        scrollTrigger: {
          trigger: featuresRef.current,
          start: 'top 80%',
        },
        opacity: 0,
        y: 40,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power3.out',
      });



      // How it works animation
      gsap.from('.step-item', {
        scrollTrigger: {
          trigger: howItWorksRef.current,
          start: 'top 80%',
        },
        opacity: 0,
        x: -30,
        duration: 0.6,
        stagger: 0.2,
        ease: 'power3.out',
      });

      // CTA animation
      gsap.from('.cta-content', {
        scrollTrigger: {
          trigger: ctaRef.current,
          start: 'top 80%',
        },
        opacity: 0,
        y: 40,
        duration: 0.8,
        ease: 'power3.out',
      });
    });

    return () => ctx.revert();
  }, []);

  const features = [
    {
      icon: Calendar,
      title: 'Smart Dock Scheduling',
      description: 'Automated slot allocation reduces congestion and truck waiting time by up to 60%.',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: Package,
      title: 'Real-Time Shipment Tracking',
      description: 'Track every shipment in real-time with GPS integration and automated status updates.',
      color: 'from-emerald-500 to-teal-500',
    },
    {
      icon: BarChart3,
      title: 'Advanced Analytics',
      description: 'Data-driven insights help optimize operations and improve decision-making.',
      color: 'from-orange-500 to-amber-500',
    },
    {
      icon: Shield,
      title: 'Role-Based Security',
      description: 'Secure access control for customers, logistics managers, and administrators.',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Clock,
      title: 'Reduced Wait Times',
      description: 'Intelligent queue management minimizes truck idle time and fuel costs.',
      color: 'from-rose-500 to-red-500',
    },
    {
      icon: Zap,
      title: 'Instant Notifications',
      description: 'Get alerts for arrivals, departures, delays, and schedule changes instantly.',
      color: 'from-yellow-500 to-orange-500',
    },
  ];



  const steps = [
    {
      number: '01',
      title: 'Schedule Your Delivery',
      description: 'Book dock slots online with our intuitive calendar interface. View real-time availability.',
    },
    {
      number: '02',
      title: 'Track Your Shipment',
      description: 'Monitor your shipment status in real-time from pickup to final delivery.',
    },
    {
      number: '03',
      title: 'Optimize Operations',
      description: 'Use analytics dashboards to identify bottlenecks and improve efficiency.',
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text">LogyShip</span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                How It Works
              </a>
              <Link to="/track" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Track Shipment
              </Link>
              <Link to="/book-shipment" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                Book Shipment
              </Link>
            </div>

            {/* CTA Buttons */}
            <div className="hidden md:flex items-center gap-4">
              <Link to="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/register">
                <Button size="sm" className="gradient-primary text-white border-0">
                  Get Started
                </Button>
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden glass border-t">
            <div className="px-4 py-4 space-y-3">
              <a href="#features" className="block py-2 text-sm font-medium">Features</a>
              <a href="#how-it-works" className="block py-2 text-sm font-medium">How It Works</a>
              <Link to="/track" className="block py-2 text-sm font-medium">Track Shipment</Link>
              <Link to="/book-shipment" className="block py-2 text-sm font-medium">Book Shipment</Link>
              <div className="pt-3 border-t space-y-2">
                <Link to="/login" className="block w-full">
                  <Button variant="outline" className="w-full">Sign In</Button>
                </Link>
                <Link to="/register" className="block w-full">
                  <Button className="w-full gradient-primary text-white border-0">Get Started</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative pt-32 pb-20 lg:pt-40 lg:pb-32 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 grid-pattern opacity-50" />
        <div className="absolute top-20 right-0 w-96 h-96 bg-logy-green/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Hero Content */}
            <div className="text-center lg:text-left">
              <div className="hero-title">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-logy-green text-sm font-medium mb-6">
                  <Zap className="w-4 h-4" />
                  Next-Gen Logistics Platform
                </span>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
                  Streamline Your{' '}
                  <span className="gradient-text">Logistics</span>{' '}
                  Operations
                </h1>
              </div>
              <p className="hero-subtitle mt-6 text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0">
                LogyShip automates dock scheduling, tracks shipments in real-time,
                and provides powerful analytics to optimize your logistics workflow.
              </p>
              <div className="hero-buttons mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start flex-wrap">
                <Link to="/register">
                  <Button size="lg" className="gradient-primary text-white border-0 btn-shine">
                    Start Free Trial
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link to="/book-shipment">
                  <Button size="lg" variant="outline">
                    <Package className="mr-2 w-5 h-5" />
                    Book Shipment
                  </Button>
                </Link>
                <Link to="/track">
                  <Button size="lg" variant="outline">
                    <MapPin className="mr-2 w-5 h-5" />
                    Track Shipment
                  </Button>
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="hero-subtitle mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-logy-green" />
                  Free 14-day trial
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-logy-green" />
                  No credit card required
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-logy-green" />
                  24/7 Support
                </span>
              </div>
            </div>

            {/* Hero Image */}
            <div className="hero-image relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/images/hero-logistics.jpg"
                  alt="Logistics Operations"
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>

              {/* Floating Stats Card */}
              <div className="absolute -bottom-6 -left-6 glass rounded-xl p-4 shadow-xl float">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-logy-green/20 flex items-center justify-center">
                    <BarChart3 className="w-6 h-6 text-logy-green" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">98%</p>
                    <p className="text-sm text-muted-foreground">Efficiency Rate</p>
                  </div>
                </div>
              </div>

              {/* Floating Status Card */}
              <div className="absolute -top-4 -right-4 glass rounded-xl p-4 shadow-xl float animation-delay-300">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-logy-green/20 flex items-center justify-center">
                    <Truck className="w-5 h-5 text-logy-green" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Live Tracking</p>
                    <p className="text-xs text-muted-foreground">1,234 Active</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>



      {/* Features Section */}
      <section id="features" ref={featuresRef} className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              Powerful Features
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">
              Everything You Need to{' '}
              <span className="gradient-text">Manage Logistics</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              Our comprehensive platform provides all the tools you need to streamline
              your logistics operations from start to finish.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="feature-card group relative p-6 rounded-2xl bg-card border hover:shadow-xl transition-all duration-300 card-hover"
              >
                <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
                <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight className="w-5 h-5 text-primary" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" ref={howItWorksRef} className="py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/images/dock-scheduling.jpg"
                  alt="Dock Scheduling Interface"
                  className="w-full h-auto object-cover"
                />
              </div>
              <div className="absolute -bottom-8 -right-8 w-48 h-48 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-full blur-2xl" />
            </div>

            {/* Content */}
            <div className="order-1 lg:order-2">
              <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                Simple Process
              </span>
              <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                How <span className="gradient-text">LogyShip</span> Works
              </h2>
              <p className="text-lg text-muted-foreground mb-10">
                Get started in minutes with our simple three-step process.
                No complex setup or training required.
              </p>

              <div className="space-y-8">
                {steps.map((step, index) => (
                  <div key={index} className="step-item flex gap-5">
                    <div className="flex-shrink-0">
                      <span className="flex items-center justify-center w-12 h-12 rounded-xl gradient-primary text-white font-bold text-lg">
                        {step.number}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                      <p className="text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Preview Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Content */}
            <div>
              <span className="inline-block px-4 py-2 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-logy-green text-sm font-medium mb-4">
                <BarChart3 className="w-4 h-4 inline mr-2" />
                Powerful Analytics
              </span>
              <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                Data-Driven{' '}
                <span className="gradient-text">Decision Making</span>
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Gain valuable insights into your logistics operations with our comprehensive
                analytics dashboard. Track KPIs, identify trends, and optimize performance.
              </p>

              <div className="space-y-4">
                {[
                  'Real-time shipment tracking and status updates',
                  'Dock utilization and efficiency metrics',
                  'Truck fleet performance analysis',
                  'Custom reports and data export',
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-logy-green flex-shrink-0" />
                    <span className="text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Image */}
            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/images/analytics-bg.jpg"
                  alt="Analytics Dashboard"
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-black/30 to-transparent" />
              </div>
              <div className="absolute -top-6 -left-6 w-32 h-32 bg-gradient-to-br from-orange-500/20 to-yellow-500/20 rounded-full blur-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Global Network Section */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Globe className="w-4 h-4 inline mr-2" />
              Global Network
            </span>
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">
              Track Shipments <span className="gradient-text">Worldwide</span>
            </h2>
            <p className="text-lg text-muted-foreground">
              Our global logistics network ensures your shipments are tracked
              and managed efficiently across borders.
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-2xl">
            <img
              src="/images/tracking-visual.jpg"
              alt="Global Tracking Network"
              className="w-full h-auto object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section ref={ctaRef} className="py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="cta-content relative rounded-3xl overflow-hidden">
            <div className="absolute inset-0 gradient-dark" />
            <div className="absolute inset-0 dot-pattern opacity-30" />

            <div className="relative px-8 py-16 md:px-16 md:py-20 text-center">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6">
                Ready to Transform Your{' '}
                <span className="text-logy-green">Logistics</span>?
              </h2>
              <p className="text-lg text-gray-300 mb-10 max-w-2xl mx-auto">
                Join thousands of companies already using LogyShip to streamline
                their logistics operations. Start your free trial today.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/register">
                  <Button size="lg" className="bg-white text-primary hover:bg-gray-100">
                    Get Started Free
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link to="/track">
                  <Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                    <Package className="mr-2 w-5 h-5" />
                    Track a Shipment
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted/50 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                  <Truck className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold gradient-text">LogyShip</span>
              </Link>
              <p className="text-sm text-muted-foreground">
                Modern logistics management platform for efficient dock scheduling
                and real-time shipment tracking.
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-foreground transition-colors">How It Works</a></li>
                <li><Link to="/track" className="hover:text-foreground transition-colors">Track Shipment</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">About Us</a></li>
                <li><Link to="/partner-registration" className="hover:text-foreground transition-colors">Become a Partner</Link></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Careers</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">API Reference</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © 2024 LogyShip. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
