'use client'

import { useState, useEffect } from 'react'
import {
  AlertTriangle, AlertCircle, CheckCircle, XCircle,
  TrendingUp, Clock, Filter, Search, Bell,
  ChevronRight, RefreshCw, X
} from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Alert {
  id: string
  type: string
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  title: string
  description: string
  source: string
  timestamp: Date
  status: 'active' | 'acknowledged' | 'resolved'
  metadata?: Record<string, any>
}

const mockAlerts: Alert[] = [
  {
    id: '1',
    type: 'fraud_alert',
    severity: 'critical',
    title: 'High fraud risk detected on Order #5821',
    description: 'Fraud score 89/100. Multiple risk factors detected including unusual shipping address and payment pattern.',
    source: 'Order Processing',
    timestamp: new Date(Date.now() - 1000 * 60 * 5),
    status: 'active',
    metadata: { orderId: '5821', fraudScore: 89 }
  },
  {
    id: '2',
    type: 'inventory_critical',
    severity: 'high',
    title: 'Critical stock level: Premium T-Shirt (Black, L)',
    description: 'Only 2 units remaining. Average daily sales: 8 units. Reorder immediately.',
    source: 'Inventory Management',
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    status: 'acknowledged',
    metadata: { sku: 'TS-BLK-L', currentStock: 2 }
  },
  {
    id: '3',
    type: 'email_failure',
    severity: 'medium',
    title: '12 cart recovery emails failed to send',
    description: 'SMTP connection timeout. Emails queued for retry.',
    source: 'Email Service',
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    status: 'active',
    metadata: { failedCount: 12 }
  },
  {
    id: '4',
    type: 'review_negative',
    severity: 'medium',
    title: 'Negative review detected - 1 star rating',
    description: 'Customer complained about product quality. AI-generated response pending approval.',
    source: 'Review Intelligence',
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    status: 'acknowledged',
    metadata: { reviewId: 'R892', rating: 1 }
  },
  {
    id: '5',
    type: 'ai_service',
    severity: 'low',
    title: 'AI service response time increased',
    description: 'Average response time: 2.8s (normal: 1.2s). Monitoring for further degradation.',
    source: 'AI Service',
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    status: 'active',
    metadata: { responseTime: 2.8 }
  },
  {
    id: '6',
    type: 'automation_success',
    severity: 'info',
    title: 'Product optimization completed successfully',
    description: '24 products optimized with improved SEO titles and descriptions.',
    source: 'Product Optimization',
    timestamp: new Date(Date.now() - 1000 * 60 * 90),
    status: 'resolved',
    metadata: { optimizedCount: 24 }
  }
]

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null)
  const [stats, setStats] = useState({
    critical: 1,
    high: 1,
    medium: 2,
    low: 1,
    info: 1,
    total: 6,
    active: 4,
    acknowledged: 2,
    resolved: 1
  })

  // Simulate real-time alert updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate new alert occasionally
      if (Math.random() > 0.8) {
        const newAlert: Alert = {
          id: Date.now().toString(),
          type: 'new_alert',
          severity: 'medium',
          title: 'New automation alert',
          description: 'This is a simulated real-time alert.',
          source: 'System',
          timestamp: new Date(),
          status: 'active'
        }
        setAlerts(prev => [newAlert, ...prev])
      }
    }, 10000)

    return () => clearInterval(interval)
  }, [])

  const filteredAlerts = alerts.filter(alert => {
    if (filter !== 'all' && alert.severity !== filter) return false
    if (searchTerm && !alert.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !alert.description.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="w-5 h-5 text-red-500" />
      case 'high': return <AlertTriangle className="w-5 h-5 text-orange-500" />
      case 'medium': return <AlertCircle className="w-5 h-5 text-yellow-500" />
      case 'low': return <Bell className="w-5 h-5 text-blue-500" />
      case 'info': return <CheckCircle className="w-5 h-5 text-green-500" />
      default: return <AlertCircle className="w-5 h-5 text-gray-500" />
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'low': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'info': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  const handleAcknowledge = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, status: 'acknowledged' } : alert
    ))
  }

  const handleResolve = (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, status: 'resolved' } : alert
    ))
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Alerts & Monitoring</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time error tracking and system monitoring
          </p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="metric-card cursor-pointer" onClick={() => setFilter('critical')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Critical</p>
              <p className="text-2xl font-bold text-red-500">{stats.critical}</p>
            </div>
            <XCircle className="w-8 h-8 text-red-500/20" />
          </div>
        </div>
        <div className="metric-card cursor-pointer" onClick={() => setFilter('high')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">High</p>
              <p className="text-2xl font-bold text-orange-500">{stats.high}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-orange-500/20" />
          </div>
        </div>
        <div className="metric-card cursor-pointer" onClick={() => setFilter('medium')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Medium</p>
              <p className="text-2xl font-bold text-yellow-500">{stats.medium}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-yellow-500/20" />
          </div>
        </div>
        <div className="metric-card cursor-pointer" onClick={() => setFilter('low')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Low</p>
              <p className="text-2xl font-bold text-blue-500">{stats.low}</p>
            </div>
            <Bell className="w-8 h-8 text-blue-500/20" />
          </div>
        </div>
        <div className="metric-card cursor-pointer" onClick={() => setFilter('all')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Active</p>
              <p className="text-2xl font-bold">{stats.active}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-gray-500/20" />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Search alerts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg text-sm ${filter === 'all' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800'}`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('critical')}
            className={`px-3 py-1 rounded-lg text-sm ${filter === 'critical' ? 'bg-red-500 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}
          >
            Critical
          </button>
          <button
            onClick={() => setFilter('high')}
            className={`px-3 py-1 rounded-lg text-sm ${filter === 'high' ? 'bg-orange-500 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}
          >
            High
          </button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.map((alert) => (
          <div
            key={alert.id}
            className="metric-card hover:shadow-lg transition-all cursor-pointer"
            onClick={() => setSelectedAlert(alert)}
          >
            <div className="flex items-start space-x-4">
              <div className="mt-1">{getSeverityIcon(alert.severity)}</div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {alert.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {alert.description}
                    </p>
                    <div className="flex items-center space-x-4 mt-3">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        <Clock className="w-3 h-3 inline mr-1" />
                        {formatDate(alert.timestamp)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Source: {alert.source}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${getSeverityColor(alert.severity)}`}>
                        {alert.severity.toUpperCase()}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        alert.status === 'active' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                        alert.status === 'acknowledged' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                        'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {alert.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
                {alert.status === 'active' && (
                  <div className="flex items-center space-x-2 mt-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAcknowledge(alert.id)
                      }}
                      className="px-3 py-1 bg-yellow-500 text-white rounded text-sm hover:bg-yellow-600"
                    >
                      Acknowledge
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleResolve(alert.id)
                      }}
                      className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedAlert(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                {getSeverityIcon(selectedAlert.severity)}
                <h2 className="text-xl font-semibold">{selectedAlert.title}</h2>
              </div>
              <button onClick={() => setSelectedAlert(null)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-gray-600 dark:text-gray-400">{selectedAlert.description}</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Severity</p>
                  <p className="font-medium capitalize">{selectedAlert.severity}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <p className="font-medium capitalize">{selectedAlert.status}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Source</p>
                  <p className="font-medium">{selectedAlert.source}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Timestamp</p>
                  <p className="font-medium">{formatDate(selectedAlert.timestamp)}</p>
                </div>
              </div>
              {selectedAlert.metadata && (
                <div>
                  <p className="text-sm text-gray-500 mb-2">Additional Information</p>
                  <div className="bg-gray-100 dark:bg-gray-900 rounded p-3">
                    <pre className="text-xs">{JSON.stringify(selectedAlert.metadata, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}