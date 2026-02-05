'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  DollarSign, TrendingUp, Calendar, List, BarChart3, Shield, Bell, Zap, 
  ArrowRight, Star, Users, Award, Sparkles, CheckCircle, Plus, 
  CreditCard, Clock, Eye, Target, Lightbulb, HeartHandshake 
} from 'lucide-react'
import Link from 'next/link'

// Hero animations
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2
    }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut"
    }
  }
}

// Feature cards data
const features = [
  {
    icon: Calendar,
    title: "Calendar View",
    description: "Visualize all your subscriptions in a beautiful calendar interface",
    color: "blue",
    delay: 0.1
  },
  {
    icon: BarChart3,
    title: "Smart Analytics",
    description: "Get insights into your spending patterns and optimize your subscriptions",
    color: "green",
    delay: 0.2
  },
  {
    icon: Bell,
    title: "Smart Reminders",
    description: "Never miss a payment with intelligent notifications and alerts",
    color: "yellow",
    delay: 0.3
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Your financial data is encrypted and stored securely",
    color: "purple",
    delay: 0.4
  },
  {
    icon: Zap,
    title: "Quick Actions",
    description: "Add, edit, or cancel subscriptions with just a few clicks",
    color: "orange",
    delay: 0.5
  },
  {
    icon: TrendingUp,
    title: "Cost Tracking",
    description: "Monitor your monthly and yearly subscription costs in real-time",
    color: "red",
    delay: 0.6
  }
]

// Stats data
const stats = [
  { number: "10K+", label: "Active Users", icon: Users },
  { number: "50K+", label: "Subscriptions Tracked", icon: List },
  { number: "$2M+", label: "Money Saved", icon: DollarSign },
  { number: "4.9★", label: "User Rating", icon: Star }
]

// Benefits data
const benefits = [
  {
    icon: Target,
    title: "Stop Overspending",
    description: "Identify unused subscriptions and save hundreds of dollars per year"
  },
  {
    icon: Eye,
    title: "Gain Visibility",
    description: "See all your subscriptions in one place and understand your spending"
  },
  {
    icon: Lightbulb,
    title: "Make Smart Decisions",
    description: "Get insights and recommendations to optimize your subscription portfolio"
  },
  {
    icon: HeartHandshake,
    title: "Peace of Mind",
    description: "Never get surprised by unexpected charges or forgotten subscriptions"
  }
]

export default function HomePage() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setIsVisible(true)
  }, [])

  const FeatureCard = ({ icon: Icon, title, description, color, delay }) => (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      whileHover={{ y: -8, scale: 1.02 }}
      className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6 hover:shadow-lg hover:shadow-primary/10 transition-all duration-300"
    >
      <div className={`w-12 h-12 bg-${color}-500/10 rounded-xl flex items-center justify-center mb-4`}>
        <Icon className={`w-6 h-6 text-${color}-500`} />
      </div>
      <h3 className="text-lg font-semibold mb-2 text-foreground">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
    </motion.div>
  )

  const StatCard = ({ number, label, icon: Icon }) => (
    <motion.div
      whileHover={{ scale: 1.05 }}
      className="text-center p-6"
    >
      <Icon className="w-8 h-8 text-primary mx-auto mb-3" />
      <div className="text-3xl font-bold text-foreground mb-1">{number}</div>
      <div className="text-muted-foreground text-sm">{label}</div>
    </motion.div>
  )

  const BenefitCard = ({ icon: Icon, title, description }) => (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="flex gap-4 p-6 bg-card/30 rounded-xl border border-border/50"
    >
      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold mb-2 text-foreground">{title}</h3>
        <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
      </div>
    </motion.div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <DollarSign size={20} className="text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">SubManager</span>
            </div>
            <div className="flex items-center gap-4">
              <Link 
                href="/login" 
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign In
              </Link>
              <Link 
                href="/signup" 
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate={isVisible ? "visible" : "hidden"}
            className="text-center"
          >
            <motion.div variants={itemVariants} className="mb-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                Take Control of Your Subscriptions
              </div>
            </motion.div>

            <motion.h1 
              variants={itemVariants}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6 leading-tight"
            >
              Never Lose Track of Your
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary/70">
                {" "}Subscriptions
              </span>
            </motion.h1>

            <motion.p 
              variants={itemVariants}
              className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto leading-relaxed"
            >
              Manage all your subscriptions in one place. Track costs, get reminders, 
              and optimize your spending with powerful analytics and insights.
            </motion.p>

            <motion.div 
              variants={itemVariants}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <Link 
                href="/dashboard"
                className="px-8 py-4 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-all duration-300 flex items-center gap-2 text-lg font-medium group"
              >
                Start Managing Now
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link 
                href="/demo"
                className="px-8 py-4 bg-card border border-border text-foreground rounded-xl hover:bg-muted/50 transition-all duration-300 text-lg font-medium"
              >
                View Demo
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-card/30">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {stats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Everything You Need to Stay in Control
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Powerful features designed to help you manage, track, and optimize your subscriptions effortlessly.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <FeatureCard key={index} {...feature} />
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Why Choose SubManager?
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Join thousands of users who have already taken control of their subscription spending.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {benefits.map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <BenefitCard {...benefit} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-3xl p-12 border border-primary/20"
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Ready to Take Control?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Start managing your subscriptions today and see how much you can save.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/signup"
                className="px-8 py-4 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-all duration-300 flex items-center gap-2 text-lg font-medium group"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link 
                href="/dashboard"
                className="px-8 py-4 bg-background border border-border text-foreground rounded-xl hover:bg-muted/50 transition-all duration-300 text-lg font-medium"
              >
                View Dashboard
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-3 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <DollarSign size={20} className="text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">SubManager</span>
            </div>
            <div className="flex items-center gap-6 text-muted-foreground">
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms
              </Link>
              <Link href="/support" className="hover:text-foreground transition-colors">
                Support
              </Link>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-border text-center text-muted-foreground">
            <p>&copy; 2025 SubManager. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
