'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatNumber, formatCurrency } from '@/lib/utils'
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis
} from 'recharts'
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingCart,
  Package, Users, AlertTriangle, CheckCircle,
  Activity, Zap, Brain, Clock
} from 'lucide-react'

// Mock data for charts
const salesData = [
  { date: 'Mon', sales: 4200, orders: 24 },
  { date: 'Tue', sales: 5100, orders: 31 },
  { date: 'Wed', sales: 3800, orders: 22 },
  { date: 'Thu', sales: 6200, orders: 38 },
  { date: 'Fri', sales: 7400, orders: 42 },
  { date: 'Sat', sales: 8900, orders: 51 },
  { date: 'Sun', sales: 6500, orders: 37 },
]

const automationData = [
  { name: 'Order Processing', success: 186, failed: 4 },
  { name: 'Cart Recovery', success: 142, failed: 8 },
  { name: 'Review Analysis', success: 89, failed: 2 },
  { name: 'Inventory', success: 56, failed: 1 },
  { name: 'Product Opt', success: 124, failed: 6 },
]

const conversionData = [
  { name: 'Visits', value: 8420 },
  { name: 'Add to Cart', value: 2840 },
  { name: 'Checkout', value: 1420 },
  { name: 'Purchase', value: 980 },
]

const aiInsights = [
  { metric: 'Sentiment', value: 85 },
  { metric: 'Fraud Detection', value: 92 },
  { metric: 'Forecast Accuracy', value: 78 },
  { metric: 'Personalization', value: 81 },
  { metric: 'Optimization', value: 73 },
]

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6']

export default function Dashboard() {
  const [metrics, setMetrics] = useState({
    revenue: 42380,
    revenueChange: 12.5,
    orders: 237,
    ordersChange: 8.2,
    conversionRate: 3.2,
    conversionChange: -2.1,
    activeAutomations: 12,
    automationSuccess: 94.2,
    cartRecoveryRate: 28.5,
    aiProcessed: 1842,
  })

  const [realtimeData, setRealtimeData] = useState(salesData)

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setRealtimeData(prev => {
        const newData = prev.map(item => ({...item}))
        const lastDay = newData[newData.length - 1]
        if (lastDay) {
          lastDay.sales = lastDay.sales + Math.floor(Math.random() * 200 - 50)
          lastDay.orders = Math.max(0, lastDay.orders + Math.floor(Math.random() * 3 - 1))
        }
        return newData
      })
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  const MetricCard = ({ title, value, change, icon: Icon, prefix = '' }: any) => (
    <div className="metric-card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold mt-2">
            {prefix}{typeof value === 'number' ? formatNumber(value) : value}
          </p>
          {change !== undefined && (
            <div className="flex items-center mt-2">
              {change >= 0 ? (
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {Math.abs(change)}%
              </span>
              <span className="text-xs text-muted-foreground ml-1">vs last week</span>
            </div>
          )}
        </div>
        <div className="p-3 bg-primary/10 rounded-lg">
          <Icon className="w-6 h-6 text-primary" />
        </div>
      </div>
    </div>
  )

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Real-time overview of your Shopify automation performance
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Revenue"
          value={formatCurrency(metrics.revenue)}
          change={metrics.revenueChange}
          icon={DollarSign}
        />
        <MetricCard
          title="Total Orders"
          value={metrics.orders}
          change={metrics.ordersChange}
          icon={ShoppingCart}
        />
        <MetricCard
          title="Conversion Rate"
          value={`${metrics.conversionRate}%`}
          change={metrics.conversionChange}
          icon={TrendingUp}
        />
        <MetricCard
          title="AI Processed"
          value={metrics.aiProcessed}
          change={24.8}
          icon={Brain}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <div className="metric-card">
          <h3 className="text-lg font-semibold mb-4">Weekly Sales & Orders</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={realtimeData}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="date" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(17, 24, 39, 0.9)', 
                  border: 'none', 
                  borderRadius: '8px' 
                }}
              />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#3B82F6"
                fill="url(#salesGradient)"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="orders"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Automation Performance */}
        <div className="metric-card">
          <h3 className="text-lg font-semibold mb-4">Automation Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={automationData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(17, 24, 39, 0.9)', 
                  border: 'none', 
                  borderRadius: '8px' 
                }}
              />
              <Bar dataKey="success" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="failed" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversion Funnel */}
        <div className="metric-card">
          <h3 className="text-lg font-semibold mb-4">Conversion Funnel</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={conversionData} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
              <XAxis type="number" className="text-xs" />
              <YAxis dataKey="name" type="category" className="text-xs" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(17, 24, 39, 0.9)', 
                  border: 'none', 
                  borderRadius: '8px' 
                }}
              />
              <Bar dataKey="value" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* AI Insights Radar */}
        <div className="metric-card">
          <h3 className="text-lg font-semibold mb-4">AI Performance Metrics</h3>
          <ResponsiveContainer width="100%" height={250}>
            <RadarChart data={aiInsights}>
              <PolarGrid className="stroke-gray-200 dark:stroke-gray-700" />
              <PolarAngleAxis dataKey="metric" className="text-xs" />
              <Radar
                name="Score"
                dataKey="value"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Overview */}
        <div className="metric-card">
          <h3 className="text-lg font-semibold mb-4">System Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                <span>Automation Engine</span>
              </div>
              <span className="status-success">Operational</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                <span>AI Service</span>
              </div>
              <span className="status-success">Connected</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-3"></div>
                <span>Cart Recovery</span>
              </div>
              <span className="status-warning">3 Pending</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                <span>Inventory Sync</span>
              </div>
              <span className="status-success">Synced</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
                <span>Email Queue</span>
              </div>
              <span className="status-error">12 Failed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="metric-card">
        <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {[
            { icon: CheckCircle, color: 'text-green-500', title: 'Order #1234 processed', desc: 'Fraud score: 12%, Customer segmented as VIP', time: '2 min ago' },
            { icon: Zap, color: 'text-blue-500', title: 'Cart recovery email sent', desc: 'Customer abandoned $249 cart - 10% discount offered', time: '5 min ago' },
            { icon: AlertTriangle, color: 'text-yellow-500', title: 'Low stock alert', desc: 'SKU-789 has only 12 units remaining', time: '12 min ago' },
            { icon: Brain, color: 'text-purple-500', title: 'Product optimized', desc: 'SEO title and description updated for 5 products', time: '18 min ago' },
            { icon: Activity, color: 'text-orange-500', title: 'Review analyzed', desc: 'Negative review detected - Response generated', time: '24 min ago' },
          ].map((item, i) => (
            <div key={i} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              <item.icon className={`w-5 h-5 mt-0.5 ${item.color}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{item.title}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{item.desc}</p>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                {item.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}