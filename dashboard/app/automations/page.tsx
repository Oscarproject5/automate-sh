'use client'

import { useState, useEffect } from 'react'
import {
  Zap, Play, Pause, CheckCircle, XCircle,
  Clock, TrendingUp, BarChart, Activity,
  RefreshCw, Settings, AlertCircle
} from 'lucide-react'
import { LineChart, Line, AreaChart, Area, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

interface Automation {
  id: string
  name: string
  type: string
  status: 'active' | 'paused' | 'error'
  lastRun: Date
  nextRun?: Date
  successRate: number
  totalRuns: number
  successfulRuns: number
  failedRuns: number
  avgDuration: number
  enabled: boolean
}

const mockAutomations: Automation[] = [
  {
    id: '1',
    name: 'Order Processing',
    type: 'order_created',
    status: 'active',
    lastRun: new Date('2024-01-01T10:00:00'),
    nextRun: new Date('2024-01-01T10:15:00'),
    successRate: 98.5,
    totalRuns: 1247,
    successfulRuns: 1228,
    failedRuns: 19,
    avgDuration: 1.2,
    enabled: true
  },
  {
    id: '2',
    name: 'Cart Recovery',
    type: 'cart_abandoned',
    status: 'active',
    lastRun: new Date('2024-01-01T09:45:00'),
    successRate: 92.3,
    totalRuns: 843,
    successfulRuns: 778,
    failedRuns: 65,
    avgDuration: 2.4,
    enabled: true
  },
  {
    id: '3',
    name: 'Review Intelligence',
    type: 'review_submitted',
    status: 'active',
    lastRun: new Date('2024-01-01T09:30:00'),
    successRate: 99.1,
    totalRuns: 456,
    successfulRuns: 452,
    failedRuns: 4,
    avgDuration: 0.8,
    enabled: true
  },
  {
    id: '4',
    name: 'Inventory Forecasting',
    type: 'inventory_check',
    status: 'paused',
    lastRun: new Date('2024-01-01T08:00:00'),
    nextRun: new Date('2024-01-01T14:00:00'),
    successRate: 87.5,
    totalRuns: 124,
    successfulRuns: 108,
    failedRuns: 16,
    avgDuration: 5.3,
    enabled: false
  },
  {
    id: '5',
    name: 'Product Optimization',
    type: 'product_updated',
    status: 'error',
    lastRun: new Date('2024-01-01T09:15:00'),
    successRate: 76.2,
    totalRuns: 289,
    successfulRuns: 220,
    failedRuns: 69,
    avgDuration: 3.7,
    enabled: true
  }
]

// Mock performance data
const performanceData = [
  { time: '00:00', success: 45, failed: 2 },
  { time: '04:00', success: 38, failed: 1 },
  { time: '08:00', success: 82, failed: 4 },
  { time: '12:00', success: 124, failed: 6 },
  { time: '16:00', success: 156, failed: 8 },
  { time: '20:00', success: 98, failed: 3 },
  { time: '23:59', success: 52, failed: 2 },
]

export default function AutomationsPage() {
  const [automations, setAutomations] = useState<Automation[]>(mockAutomations)
  const [selectedAutomation, setSelectedAutomation] = useState<Automation | null>(null)
  const [stats, setStats] = useState({
    totalActive: 3,
    totalPaused: 1,
    totalError: 1,
    overallSuccessRate: 90.7,
    totalExecutions: 2859,
    avgResponseTime: 2.48
  })

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setAutomations(prev => prev.map(automation => ({
        ...automation,
        lastRun: new Date(automation.lastRun.getTime() + Math.random() * 1000 * 60),
        totalRuns: automation.totalRuns + Math.floor(Math.random() * 2),
        successfulRuns: automation.successfulRuns + Math.floor(Math.random() * 2)
      })))
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const toggleAutomation = (id: string) => {
    setAutomations(prev => prev.map(automation => {
      if (automation.id === id) {
        return {
          ...automation,
          enabled: !automation.enabled,
          status: !automation.enabled ? 'active' : 'paused'
        }
      }
      return automation
    }))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'paused': return <Pause className="w-5 h-5 text-yellow-500" />
      case 'error': return <XCircle className="w-5 h-5 text-red-500" />
      default: return <AlertCircle className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'paused': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'error': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds.toFixed(1)}s`
    return `${(seconds / 60).toFixed(1)}m`
  }

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Automations</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Monitor and manage your automation workflows
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 flex items-center space-x-2">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh All</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active</p>
              <p className="text-2xl font-bold text-green-500">{stats.totalActive}</p>
            </div>
            <Play className="w-8 h-8 text-green-500/20" />
          </div>
        </div>
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Paused</p>
              <p className="text-2xl font-bold text-yellow-500">{stats.totalPaused}</p>
            </div>
            <Pause className="w-8 h-8 text-yellow-500/20" />
          </div>
        </div>
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Errors</p>
              <p className="text-2xl font-bold text-red-500">{stats.totalError}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-500/20" />
          </div>
        </div>
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Success Rate</p>
              <p className="text-2xl font-bold">{stats.overallSuccessRate}%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-500/20" />
          </div>
        </div>
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Executions</p>
              <p className="text-2xl font-bold">{stats.totalExecutions}</p>
            </div>
            <Activity className="w-8 h-8 text-purple-500/20" />
          </div>
        </div>
        <div className="metric-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Avg Time</p>
              <p className="text-2xl font-bold">{stats.avgResponseTime}s</p>
            </div>
            <Clock className="w-8 h-8 text-orange-500/20" />
          </div>
        </div>
      </div>

      {/* Performance Chart */}
      <div className="metric-card">
        <h3 className="text-lg font-semibold mb-4">24-Hour Performance</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={performanceData}>
            <defs>
              <linearGradient id="successGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="failedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
            <XAxis dataKey="time" className="text-xs" />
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
              dataKey="success"
              stroke="#10B981"
              fill="url(#successGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="failed"
              stroke="#EF4444"
              fill="url(#failedGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Automations List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Automation Workflows</h3>
        {automations.map((automation) => (
          <div
            key={automation.id}
            className="metric-card hover:shadow-lg transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div>{getStatusIcon(automation.status)}</div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {automation.name}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Type: {automation.type}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-6">
                <div className="text-right">
                  <p className="text-sm text-gray-500">Success Rate</p>
                  <p className={`text-lg font-semibold ${
                    automation.successRate >= 95 ? 'text-green-500' :
                    automation.successRate >= 80 ? 'text-yellow-500' :
                    'text-red-500'
                  }`}>
                    {automation.successRate}%
                  </p>
                </div>
                
                <div className="text-right">
                  <p className="text-sm text-gray-500">Total Runs</p>
                  <p className="text-lg font-semibold">{automation.totalRuns}</p>
                </div>
                
                <div className="text-right">
                  <p className="text-sm text-gray-500">Avg Duration</p>
                  <p className="text-lg font-semibold">{formatDuration(automation.avgDuration)}</p>
                </div>
                
                <div className="text-right">
                  <p className="text-sm text-gray-500">Last Run</p>
                  <p className="text-sm" suppressHydrationWarning>{formatDate(automation.lastRun)}</p>
                </div>
                
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(automation.status)}`}>
                  {automation.status.toUpperCase()}
                </span>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => toggleAutomation(automation.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      automation.enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        automation.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Success: {automation.successfulRuns}</span>
                <span>Failed: {automation.failedRuns}</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${automation.successRate}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}