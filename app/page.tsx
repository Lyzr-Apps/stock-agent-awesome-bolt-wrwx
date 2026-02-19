'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import {
  getScheduleLogs,
  cronToHuman,
  useScheduler,
} from '@/lib/scheduler'
import type { ExecutionLog } from '@/lib/scheduler'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FiTrendingUp,
  FiTrendingDown,
  FiPlus,
  FiTrash2,
  FiClock,
  FiMail,
  FiSettings,
  FiRefreshCw,
  FiPlay,
  FiPause,
  FiSearch,
  FiChevronDown,
  FiChevronUp,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiBarChart2,
  FiActivity,
  FiCalendar,
  FiExternalLink,
} from 'react-icons/fi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AGENT_ID = '699771140e98ba5c96c4676e'
const SCHEDULE_ID = '6997711b399dfadeac37bc2d'
const LS_WATCHLIST = 'stockpulse_watchlist'
const LS_REPORTS = 'stockpulse_reports'
const LS_SETTINGS = 'stockpulse_settings'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WatchlistItem {
  ticker: string
  companyName: string
  dateAdded: string
}

interface StockAnalysis {
  ticker: string
  company_name: string
  current_price: string
  price_change: string
  change_percent: string
  trend: string
  support_level: string
  resistance_level: string
  volume_assessment: string
  news_highlights: string
}

interface TopMover {
  ticker: string
  change_percent: string
}

interface AnalysisReport {
  id: string
  executive_summary: string
  stock_analyses: StockAnalysis[]
  top_gainer: TopMover
  top_loser: TopMover
  action_items: string[]
  report_date: string
  email_status: string
  savedAt: string
}

interface UserSettings {
  email: string
  deliveryHour: string
  deliveryMinute: string
  timezone: string
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-medium text-sm mt-3 mb-1 tracking-wider uppercase">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-medium text-base mt-3 mb-1 tracking-wider">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-normal text-lg mt-4 mb-2 tracking-wider">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-medium">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function generateId() {
  return Math.random().toString(36).substring(2, 15)
}

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_WATCHLIST: WatchlistItem[] = [
  { ticker: 'AAPL', companyName: 'Apple Inc.', dateAdded: '2025-01-15' },
  { ticker: 'MSFT', companyName: 'Microsoft Corporation', dateAdded: '2025-01-15' },
  { ticker: 'GOOGL', companyName: 'Alphabet Inc.', dateAdded: '2025-01-16' },
  { ticker: 'AMZN', companyName: 'Amazon.com Inc.', dateAdded: '2025-01-17' },
  { ticker: 'NVDA', companyName: 'NVIDIA Corporation', dateAdded: '2025-01-18' },
]

const SAMPLE_REPORT: AnalysisReport = {
  id: 'sample-001',
  executive_summary:
    'Markets showed mixed signals today with technology stocks leading gains while energy sectors pulled back. The S&P 500 rose 0.3% as investor sentiment improved following strong earnings reports from major tech companies. Key watchlist stocks demonstrated varied performance with notable strength in semiconductor names.',
  stock_analyses: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      current_price: '$198.45',
      price_change: '+$3.21',
      change_percent: '+1.64%',
      trend: 'Bullish',
      support_level: '$192.00',
      resistance_level: '$205.00',
      volume_assessment: 'Above average volume, 15% higher than 20-day average',
      news_highlights: 'Strong iPhone 16 demand in emerging markets; new AI features announced for WWDC',
    },
    {
      ticker: 'MSFT',
      company_name: 'Microsoft Corporation',
      current_price: '$425.80',
      price_change: '+$5.40',
      change_percent: '+1.28%',
      trend: 'Bullish',
      support_level: '$415.00',
      resistance_level: '$440.00',
      volume_assessment: 'Average volume',
      news_highlights: 'Azure cloud revenue growth accelerating; Copilot adoption exceeding expectations',
    },
    {
      ticker: 'GOOGL',
      company_name: 'Alphabet Inc.',
      current_price: '$175.20',
      price_change: '-$1.30',
      change_percent: '-0.74%',
      trend: 'Neutral',
      support_level: '$170.00',
      resistance_level: '$182.00',
      volume_assessment: 'Below average volume',
      news_highlights: 'Antitrust ruling impact being assessed; Gemini AI model updates planned',
    },
    {
      ticker: 'AMZN',
      company_name: 'Amazon.com Inc.',
      current_price: '$192.15',
      price_change: '+$2.85',
      change_percent: '+1.51%',
      trend: 'Bullish',
      support_level: '$185.00',
      resistance_level: '$200.00',
      volume_assessment: 'Slightly above average',
      news_highlights: 'AWS growth reaccelerating; Prime membership at all-time high',
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corporation',
      current_price: '$142.50',
      price_change: '-$4.80',
      change_percent: '-3.26%',
      trend: 'Bearish',
      support_level: '$135.00',
      resistance_level: '$150.00',
      volume_assessment: 'High volume selloff, 40% above average',
      news_highlights: 'Export restrictions concerns; next-gen Blackwell chip supply constraints reported',
    },
  ],
  top_gainer: { ticker: 'AAPL', change_percent: '+1.64%' },
  top_loser: { ticker: 'NVDA', change_percent: '-3.26%' },
  action_items: [
    'Consider adding to AAPL position on continued momentum above $195 support',
    'Monitor NVDA closely for potential buying opportunity near $135 support level',
    'MSFT approaching resistance at $440 - consider taking partial profits if reached',
    'Set alerts for GOOGL antitrust ruling updates which could impact share price',
    'Review AMZN ahead of upcoming earnings report next week',
  ],
  report_date: 'February 19, 2026',
  email_status: 'Sent successfully',
  savedAt: new Date().toISOString(),
}

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-medium mb-2 tracking-wider">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground text-sm tracking-widest uppercase"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function TrendBadge({ trend }: { trend: string }) {
  const t = (trend ?? '').toLowerCase()
  if (t.includes('bullish')) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs tracking-widest uppercase border border-green-300 text-green-700 bg-green-50">
        <FiTrendingUp className="w-3 h-3" /> Bullish
      </span>
    )
  }
  if (t.includes('bearish')) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs tracking-widest uppercase border border-red-300 text-red-700 bg-red-50">
        <FiTrendingDown className="w-3 h-3" /> Bearish
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs tracking-widest uppercase border border-border text-muted-foreground">
      <FiActivity className="w-3 h-3" /> Neutral
    </span>
  )
}

function StatCard({
  label,
  value,
  subValue,
  icon,
}: {
  label: string
  value: string
  subValue?: string
  icon: React.ReactNode
}) {
  return (
    <Card className="border border-border shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">{label}</p>
            <p className="text-2xl font-light tracking-wide">{value}</p>
            {subValue && (
              <p className="text-xs text-muted-foreground mt-1 tracking-wide">{subValue}</p>
            )}
          </div>
          <div className="text-primary opacity-60">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

function StockAnalysisCard({ stock }: { stock: StockAnalysis }) {
  const [expanded, setExpanded] = useState(false)
  const changeStr = stock?.change_percent ?? ''
  const isPositive = changeStr.includes('+')
  const isNegative = changeStr.includes('-')

  return (
    <Card className="border border-border shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-light tracking-widest">{stock?.ticker ?? 'N/A'}</h3>
              <TrendBadge trend={stock?.trend ?? ''} />
            </div>
            <p className="text-xs text-muted-foreground tracking-wider mt-1">
              {stock?.company_name ?? ''}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-light tracking-wide">{stock?.current_price ?? 'N/A'}</p>
            <p className={`text-sm tracking-wide ${isPositive ? 'text-green-700' : isNegative ? 'text-red-700' : 'text-muted-foreground'}`}>
              {stock?.price_change ?? ''} ({stock?.change_percent ?? ''})
            </p>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-[10px] tracking-[0.2em] uppercase text-primary hover:text-primary/80 transition-colors"
        >
          {expanded ? 'Less Detail' : 'More Detail'}
          {expanded ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
        </button>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-border space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">Support</p>
                <p className="text-sm font-light">{stock?.support_level ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">Resistance</p>
                <p className="text-sm font-light">{stock?.resistance_level ?? 'N/A'}</p>
              </div>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">Volume</p>
              <p className="text-sm font-light leading-relaxed">{stock?.volume_assessment ?? 'N/A'}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">News</p>
              <p className="text-sm font-light leading-relaxed">{stock?.news_highlights ?? 'N/A'}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [activeView, setActiveView] = useState<'dashboard' | 'watchlist' | 'history'>('dashboard')
  const [sampleMode, setSampleMode] = useState(false)

  // Watchlist
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [newTicker, setNewTicker] = useState('')
  const [tickerError, setTickerError] = useState('')

  // Reports
  const [reports, setReports] = useState<AnalysisReport[]>([])
  const [selectedReport, setSelectedReport] = useState<AnalysisReport | null>(null)
  const [reportDialogOpen, setReportDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Settings
  const [settings, setSettings] = useState<UserSettings>({
    email: '',
    deliveryHour: '7',
    deliveryMinute: '00',
    timezone: 'America/New_York',
  })
  const [settingsSaved, setSettingsSaved] = useState(false)

  // Agent
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Schedule
  const {
    schedules,
    loading: scheduleLoading,
    error: scheduleError,
    fetchSchedules,
    toggleSchedule,
    trigger,
  } = useScheduler()
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)

  // ---------------------------------------------------------------------------
  // LocalStorage load
  // ---------------------------------------------------------------------------

  useEffect(() => {
    try {
      const savedWatchlist = localStorage.getItem(LS_WATCHLIST)
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed)) setWatchlist(parsed)
      }
    } catch {
      /* ignore */
    }
    try {
      const savedReports = localStorage.getItem(LS_REPORTS)
      if (savedReports) {
        const parsed = JSON.parse(savedReports)
        if (Array.isArray(parsed)) setReports(parsed)
      }
    } catch {
      /* ignore */
    }
    try {
      const savedSettings = localStorage.getItem(LS_SETTINGS)
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings)
        if (parsed && typeof parsed === 'object') {
          setSettings((prev) => ({ ...prev, ...parsed }))
        }
      }
    } catch {
      /* ignore */
    }
  }, [])

  // Load schedule data on mount
  useEffect(() => {
    fetchSchedules()
    loadLogs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (result.success) {
        setExecutionLogs(Array.isArray(result.executions) ? result.executions : [])
      }
    } catch {
      /* ignore */
    }
    setLogsLoading(false)
  }, [])

  // ---------------------------------------------------------------------------
  // LocalStorage save
  // ---------------------------------------------------------------------------

  useEffect(() => {
    localStorage.setItem(LS_WATCHLIST, JSON.stringify(watchlist))
  }, [watchlist])

  useEffect(() => {
    localStorage.setItem(LS_REPORTS, JSON.stringify(reports))
  }, [reports])

  // ---------------------------------------------------------------------------
  // Data resolution (sample vs real)
  // ---------------------------------------------------------------------------

  const displayWatchlist = sampleMode && watchlist.length === 0 ? SAMPLE_WATCHLIST : watchlist
  const displayReports = sampleMode && reports.length === 0 ? [SAMPLE_REPORT] : reports
  const latestReport = displayReports.length > 0 ? displayReports[0] : null

  // ---------------------------------------------------------------------------
  // Watchlist actions
  // ---------------------------------------------------------------------------

  const addTicker = useCallback(
    (tickerVal?: string) => {
      const t = (tickerVal ?? newTicker).trim().toUpperCase()
      setTickerError('')
      if (!t) return
      if (!/^[A-Z]{1,5}$/.test(t)) {
        setTickerError('Ticker must be 1-5 uppercase letters')
        return
      }
      const activeList = sampleMode && watchlist.length === 0 ? SAMPLE_WATCHLIST : watchlist
      if (activeList.some((item) => item.ticker === t)) {
        setTickerError(`${t} is already in your watchlist`)
        return
      }
      const newItem: WatchlistItem = {
        ticker: t,
        companyName: '',
        dateAdded: new Date().toISOString().split('T')[0],
      }
      if (sampleMode && watchlist.length === 0) {
        setWatchlist([...SAMPLE_WATCHLIST, newItem])
      } else {
        setWatchlist((prev) => [...prev, newItem])
      }
      setNewTicker('')
    },
    [newTicker, watchlist, sampleMode]
  )

  const removeTicker = useCallback(
    (ticker: string) => {
      if (sampleMode && watchlist.length === 0) {
        setWatchlist(SAMPLE_WATCHLIST.filter((item) => item.ticker !== ticker))
      } else {
        setWatchlist((prev) => prev.filter((item) => item.ticker !== ticker))
      }
    },
    [watchlist, sampleMode]
  )

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  const saveSettings = useCallback(() => {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings))
    setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2000)
  }, [settings])

  // ---------------------------------------------------------------------------
  // Run Analysis
  // ---------------------------------------------------------------------------

  const runAnalysis = useCallback(async () => {
    const tickers = displayWatchlist.map((item) => item.ticker)
    if (tickers.length === 0) {
      setAnalysisError('Add stocks to your watchlist before running analysis')
      return
    }

    setAnalysisLoading(true)
    setAnalysisError('')
    setActiveAgentId(AGENT_ID)

    try {
      const emailPart = settings.email ? ` and send the morning report to ${settings.email}` : ''
      const message = `Analyze the following watchlist stocks${emailPart}: ${tickers.join(', ')}`
      const result: AIAgentResponse = await callAIAgent(message, AGENT_ID)

      if (result.success && result?.response?.status === 'success') {
        const data = result.response.result
        const report: AnalysisReport = {
          id: generateId(),
          executive_summary: data?.executive_summary ?? '',
          stock_analyses: Array.isArray(data?.stock_analyses) ? data.stock_analyses : [],
          top_gainer: data?.top_gainer ?? { ticker: 'N/A', change_percent: 'N/A' },
          top_loser: data?.top_loser ?? { ticker: 'N/A', change_percent: 'N/A' },
          action_items: Array.isArray(data?.action_items) ? data.action_items : [],
          report_date: data?.report_date ?? new Date().toLocaleDateString(),
          email_status: data?.email_status ?? 'Unknown',
          savedAt: new Date().toISOString(),
        }
        setReports((prev) => [report, ...prev])

        // Update watchlist company names from analysis
        if (Array.isArray(data?.stock_analyses)) {
          setWatchlist((prev) =>
            prev.map((item) => {
              const analysis = data.stock_analyses.find(
                (a: StockAnalysis) => a?.ticker === item.ticker
              )
              if (analysis?.company_name) {
                return { ...item, companyName: analysis.company_name }
              }
              return item
            })
          )
        }
      } else {
        setAnalysisError(result?.error ?? result?.response?.message ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setAnalysisError('Network error. Please check your connection and try again.')
    }

    setAnalysisLoading(false)
    setActiveAgentId(null)
  }, [displayWatchlist, settings.email])

  // ---------------------------------------------------------------------------
  // Schedule helpers
  // ---------------------------------------------------------------------------

  const currentSchedule = useMemo(() => {
    return schedules.find((s) => s.id === SCHEDULE_ID) ?? null
  }, [schedules])

  const handleToggleSchedule = useCallback(async () => {
    if (!currentSchedule) return
    await toggleSchedule(currentSchedule)
    await fetchSchedules()
  }, [currentSchedule, toggleSchedule, fetchSchedules])

  const handleTriggerNow = useCallback(async () => {
    await trigger(SCHEDULE_ID)
    await loadLogs()
  }, [trigger, loadLogs])

  // ---------------------------------------------------------------------------
  // Filtered reports
  // ---------------------------------------------------------------------------

  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return displayReports
    const q = searchQuery.toLowerCase()
    return displayReports.filter(
      (r) =>
        (r.report_date ?? '').toLowerCase().includes(q) ||
        (r.executive_summary ?? '').toLowerCase().includes(q) ||
        (Array.isArray(r.stock_analyses) &&
          r.stock_analyses.some((s) => (s?.ticker ?? '').toLowerCase().includes(q)))
    )
  }, [displayReports, searchQuery])

  // ---------------------------------------------------------------------------
  // Navigation items
  // ---------------------------------------------------------------------------

  const navItems = [
    { key: 'dashboard' as const, label: 'Dashboard', icon: <FiBarChart2 className="w-4 h-4" /> },
    { key: 'watchlist' as const, label: 'Watchlist', icon: <FiActivity className="w-4 h-4" /> },
    { key: 'history' as const, label: 'Report History', icon: <FiCalendar className="w-4 h-4" /> },
  ]

  // ---------------------------------------------------------------------------
  // Render: Dashboard View
  // ---------------------------------------------------------------------------

  function renderDashboard() {
    const topGainer = latestReport?.top_gainer
    const topLoser = latestReport?.top_loser
    const stockCount = displayWatchlist.length
    const nextRun = currentSchedule?.next_run_time
      ? new Date(currentSchedule.next_run_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '7:00 AM'

    return (
      <div className="space-y-8">
        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            label="Watchlist"
            value={String(stockCount)}
            subValue={stockCount === 1 ? 'stock tracked' : 'stocks tracked'}
            icon={<FiBarChart2 className="w-5 h-5" />}
          />
          <StatCard
            label="Top Gainer"
            value={topGainer?.ticker ?? '--'}
            subValue={topGainer?.change_percent ?? 'No data yet'}
            icon={<FiTrendingUp className="w-5 h-5" />}
          />
          <StatCard
            label="Top Loser"
            value={topLoser?.ticker ?? '--'}
            subValue={topLoser?.change_percent ?? 'No data yet'}
            icon={<FiTrendingDown className="w-5 h-5" />}
          />
          <StatCard
            label="Next Report"
            value={nextRun}
            subValue={currentSchedule?.timezone ?? 'America/New_York'}
            icon={<FiClock className="w-5 h-5" />}
          />
        </div>

        {/* Latest Report Preview */}
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm tracking-[0.2em] uppercase font-normal">Latest Report</CardTitle>
              {latestReport && (
                <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-light">
                  {latestReport.report_date ?? 'Unknown date'}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {latestReport ? (
              <div className="space-y-5">
                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Executive Summary</p>
                  <div className="text-sm font-light leading-relaxed">
                    {renderMarkdown(latestReport.executive_summary ?? '')}
                  </div>
                </div>

                <Separator />

                <div>
                  <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-3">Top Movers</p>
                  <div className="space-y-2">
                    {Array.isArray(latestReport.stock_analyses) &&
                      latestReport.stock_analyses.slice(0, 3).map((stock, idx) => (
                        <div key={idx} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                          <div className="flex items-center gap-3">
                            <span className="text-sm tracking-widest font-light">{stock?.ticker ?? 'N/A'}</span>
                            <TrendBadge trend={stock?.trend ?? ''} />
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-light">{stock?.current_price ?? ''}</span>
                            <span className={`ml-2 text-xs ${(stock?.change_percent ?? '').includes('+') ? 'text-green-700' : (stock?.change_percent ?? '').includes('-') ? 'text-red-700' : 'text-muted-foreground'}`}>
                              {stock?.change_percent ?? ''}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {latestReport.email_status && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FiMail className="w-3 h-3" />
                    <span className="tracking-wider">{latestReport.email_status}</span>
                  </div>
                )}

                <Button
                  variant="outline"
                  className="w-full tracking-[0.15em] uppercase text-xs font-light h-10"
                  onClick={() => {
                    setSelectedReport(latestReport)
                    setReportDialogOpen(true)
                  }}
                >
                  View Full Report
                </Button>
              </div>
            ) : (
              <div className="text-center py-12">
                <FiBarChart2 className="w-8 h-8 mx-auto text-muted-foreground/40 mb-4" />
                <p className="text-sm text-muted-foreground tracking-wider">No reports yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1 tracking-wide">
                  Add stocks to your watchlist and run an analysis
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Add + Run Analysis */}
        <Card className="border border-border shadow-sm">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2">Quick Add to Watchlist</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="AAPL"
                    value={newTicker}
                    onChange={(e) => {
                      setNewTicker(e.target.value.toUpperCase())
                      setTickerError('')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addTicker()
                    }}
                    className="flex-1 tracking-widest text-sm font-light h-10"
                    maxLength={5}
                  />
                  <Button
                    onClick={() => addTicker()}
                    variant="outline"
                    className="tracking-[0.15em] uppercase text-xs font-light h-10 px-4"
                  >
                    <FiPlus className="w-4 h-4 mr-1" /> Add
                  </Button>
                </div>
                {tickerError && (
                  <p className="text-xs text-destructive mt-1 tracking-wide">{tickerError}</p>
                )}
              </div>
              <div className="flex items-end">
                <Button
                  onClick={runAnalysis}
                  disabled={analysisLoading}
                  className="tracking-[0.15em] uppercase text-xs font-light h-10 px-6 bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {analysisLoading ? (
                    <>
                      <FiRefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <FiPlay className="w-4 h-4 mr-2" />
                      Run Analysis
                    </>
                  )}
                </Button>
              </div>
            </div>
            {analysisError && (
              <div className="mt-3 p-3 border border-destructive/30 bg-destructive/5 flex items-start gap-2">
                <FiAlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-destructive tracking-wide">{analysisError}</p>
                  <button
                    onClick={runAnalysis}
                    className="text-[10px] tracking-[0.2em] uppercase text-destructive underline mt-1"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Render: Watchlist View
  // ---------------------------------------------------------------------------

  function renderWatchlist() {
    return (
      <div className="space-y-8">
        {/* Add Ticker */}
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm tracking-[0.2em] uppercase font-normal">Add Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input
                placeholder="Enter ticker symbol (e.g., AAPL)"
                value={newTicker}
                onChange={(e) => {
                  setNewTicker(e.target.value.toUpperCase())
                  setTickerError('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addTicker()
                }}
                className="flex-1 tracking-widest text-sm font-light h-10"
                maxLength={5}
              />
              <Button
                onClick={() => addTicker()}
                className="tracking-[0.15em] uppercase text-xs font-light h-10 px-6 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <FiPlus className="w-4 h-4 mr-1" /> Add Ticker
              </Button>
            </div>
            {tickerError && (
              <p className="text-xs text-destructive mt-2 tracking-wide">{tickerError}</p>
            )}
          </CardContent>
        </Card>

        {/* Watchlist Table */}
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm tracking-[0.2em] uppercase font-normal">
              Your Watchlist ({displayWatchlist.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {displayWatchlist.length > 0 ? (
              <div className="divide-y divide-border">
                <div className="grid grid-cols-12 gap-4 py-3 text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                  <div className="col-span-3">Ticker</div>
                  <div className="col-span-5">Company</div>
                  <div className="col-span-3">Date Added</div>
                  <div className="col-span-1"></div>
                </div>
                {displayWatchlist.map((item, idx) => (
                  <div key={item.ticker + idx} className="grid grid-cols-12 gap-4 py-3 items-center">
                    <div className="col-span-3">
                      <span className="text-sm tracking-widest font-light">{item.ticker}</span>
                    </div>
                    <div className="col-span-5">
                      <span className="text-sm text-muted-foreground font-light tracking-wide">
                        {item.companyName || '--'}
                      </span>
                    </div>
                    <div className="col-span-3">
                      <span className="text-xs text-muted-foreground tracking-wide">
                        {item.dateAdded}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <button
                        onClick={() => removeTicker(item.ticker)}
                        className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                        aria-label={`Remove ${item.ticker}`}
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FiActivity className="w-8 h-8 mx-auto text-muted-foreground/40 mb-4" />
                <p className="text-sm text-muted-foreground tracking-wider">Your watchlist is empty</p>
                <p className="text-xs text-muted-foreground/60 mt-1 tracking-wide">
                  Add your first stock above to get started
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Settings Panel */}
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm tracking-[0.2em] uppercase font-normal flex items-center gap-2">
              <FiSettings className="w-4 h-4" /> Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Email */}
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                Report Email Address
              </Label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={settings.email}
                onChange={(e) => setSettings((prev) => ({ ...prev, email: e.target.value }))}
                className="mt-2 tracking-wide text-sm font-light h-10"
              />
              <p className="text-[10px] text-muted-foreground/60 mt-1 tracking-wide">
                Daily reports will be sent to this address
              </p>
            </div>

            {/* Delivery Time */}
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                Delivery Time
              </Label>
              <div className="flex gap-2 mt-2">
                <Select
                  value={settings.deliveryHour}
                  onValueChange={(v) => setSettings((prev) => ({ ...prev, deliveryHour: v }))}
                >
                  <SelectTrigger className="w-24 h-10 text-sm font-light tracking-wide">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => (
                      <SelectItem key={i} value={String(i)}>
                        {String(i).padStart(2, '0')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="flex items-center text-muted-foreground">:</span>
                <Select
                  value={settings.deliveryMinute}
                  onValueChange={(v) => setSettings((prev) => ({ ...prev, deliveryMinute: v }))}
                >
                  <SelectTrigger className="w-24 h-10 text-sm font-light tracking-wide">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['00', '15', '30', '45'].map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Timezone */}
            <div>
              <Label className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">
                Timezone
              </Label>
              <Select
                value={settings.timezone}
                onValueChange={(v) => setSettings((prev) => ({ ...prev, timezone: v }))}
              >
                <SelectTrigger className="mt-2 h-10 text-sm font-light tracking-wide">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Save */}
            <div className="flex items-center gap-3">
              <Button
                onClick={saveSettings}
                className="tracking-[0.15em] uppercase text-xs font-light h-10 px-6 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Save Settings
              </Button>
              {settingsSaved && (
                <span className="flex items-center gap-1 text-xs text-green-700 tracking-wider">
                  <FiCheck className="w-3 h-3" /> Saved
                </span>
              )}
            </div>

            <Separator />

            {/* Schedule Status */}
            <div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-4">Schedule Management</p>

              {scheduleLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-6 w-32" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 ${currentSchedule?.is_active ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
                      <span className="text-sm font-light tracking-wider">
                        {currentSchedule?.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleToggleSchedule}
                        disabled={scheduleLoading || !currentSchedule}
                        className="tracking-[0.15em] uppercase text-[10px] font-light h-8 px-3"
                      >
                        {currentSchedule?.is_active ? (
                          <>
                            <FiPause className="w-3 h-3 mr-1" /> Pause
                          </>
                        ) : (
                          <>
                            <FiPlay className="w-3 h-3 mr-1" /> Resume
                          </>
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleTriggerNow}
                        disabled={scheduleLoading}
                        className="tracking-[0.15em] uppercase text-[10px] font-light h-8 px-3"
                      >
                        <FiRefreshCw className="w-3 h-3 mr-1" /> Run Now
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">Schedule</p>
                      <p className="text-xs font-light tracking-wide">
                        {currentSchedule?.cron_expression ? cronToHuman(currentSchedule.cron_expression) : 'Every day at 7:00'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-1">Timezone</p>
                      <p className="text-xs font-light tracking-wide">
                        {currentSchedule?.timezone ?? 'America/New_York'}
                      </p>
                    </div>
                  </div>

                  {scheduleError && (
                    <p className="text-xs text-destructive tracking-wide">{scheduleError}</p>
                  )}
                </div>
              )}
            </div>

            <Separator />

            {/* Execution Logs */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Recent Executions</p>
                <button
                  onClick={loadLogs}
                  className="text-[10px] tracking-[0.2em] uppercase text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                >
                  <FiRefreshCw className={`w-3 h-3 ${logsLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
              </div>

              {logsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : executionLogs.length > 0 ? (
                <div className="divide-y divide-border">
                  {executionLogs.map((log, idx) => (
                    <div key={log?.id ?? idx} className="flex items-center justify-between py-2">
                      <div className="flex items-center gap-2">
                        {log?.success ? (
                          <FiCheck className="w-3 h-3 text-green-600" />
                        ) : (
                          <FiX className="w-3 h-3 text-destructive" />
                        )}
                        <span className="text-xs font-light tracking-wide">
                          {log?.executed_at
                            ? new Date(log.executed_at).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Unknown'}
                        </span>
                      </div>
                      <span className={`text-[10px] tracking-wider uppercase ${log?.success ? 'text-green-600' : 'text-destructive'}`}>
                        {log?.success ? 'Success' : 'Failed'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground/60 tracking-wide py-4 text-center">
                  No execution logs available
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Render: Report History View
  // ---------------------------------------------------------------------------

  function renderHistory() {
    return (
      <div className="space-y-6">
        {/* Search */}
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search reports by date, ticker, or content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 tracking-wide text-sm font-light h-10"
          />
        </div>

        {/* Report List */}
        {filteredReports.length > 0 ? (
          <div className="space-y-4">
            {filteredReports.map((report, idx) => {
              const analyses = Array.isArray(report?.stock_analyses) ? report.stock_analyses : []
              return (
                <Card key={report?.id ?? idx} className="border border-border shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-light">
                          {report?.report_date ?? 'Unknown date'}
                        </Badge>
                        <span className="text-xs text-muted-foreground tracking-wide">
                          {analyses.length} stock{analyses.length !== 1 ? 's' : ''} analyzed
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {report?.email_status && (
                          <span className="flex items-center gap-1 text-[10px] text-muted-foreground tracking-wide">
                            <FiMail className="w-3 h-3" />
                            {report.email_status}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-light leading-relaxed text-foreground/80 line-clamp-2 mb-4">
                      {report?.executive_summary ?? 'No summary available'}
                    </p>

                    {/* Quick ticker badges */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      {analyses.slice(0, 5).map((s, si) => (
                        <span
                          key={si}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] tracking-widest uppercase border ${
                            (s?.change_percent ?? '').includes('+')
                              ? 'border-green-200 text-green-700 bg-green-50/50'
                              : (s?.change_percent ?? '').includes('-')
                              ? 'border-red-200 text-red-700 bg-red-50/50'
                              : 'border-border text-muted-foreground'
                          }`}
                        >
                          {s?.ticker ?? 'N/A'} {s?.change_percent ?? ''}
                        </span>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="tracking-[0.15em] uppercase text-[10px] font-light h-8"
                      onClick={() => {
                        setSelectedReport(report)
                        setReportDialogOpen(true)
                      }}
                    >
                      <FiExternalLink className="w-3 h-3 mr-1" /> View Full Report
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <Card className="border border-border shadow-sm">
            <CardContent className="text-center py-16">
              <FiCalendar className="w-8 h-8 mx-auto text-muted-foreground/40 mb-4" />
              <p className="text-sm text-muted-foreground tracking-wider">
                {searchQuery ? 'No reports match your search' : 'No reports yet'}
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1 tracking-wide">
                {searchQuery ? 'Try a different search term' : 'Run your first analysis from the Dashboard'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Render: Report Detail Dialog
  // ---------------------------------------------------------------------------

  function renderReportDialog() {
    if (!selectedReport) return null
    const analyses = Array.isArray(selectedReport.stock_analyses) ? selectedReport.stock_analyses : []
    const actionItems = Array.isArray(selectedReport.action_items) ? selectedReport.action_items : []

    return (
      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-sm tracking-[0.2em] uppercase font-normal flex items-center gap-3">
              Analysis Report
              <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-light">
                {selectedReport.report_date ?? 'Unknown'}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-8 pb-6">
              {/* Executive Summary */}
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-3">Executive Summary</p>
                <div className="text-sm font-light leading-relaxed">
                  {renderMarkdown(selectedReport.executive_summary ?? '')}
                </div>
              </div>

              <Separator />

              {/* Top Movers */}
              <div className="grid grid-cols-2 gap-6">
                <Card className="border border-green-200 bg-green-50/30 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-green-700 mb-1">Top Gainer</p>
                    <p className="text-lg font-light tracking-widest">{selectedReport.top_gainer?.ticker ?? 'N/A'}</p>
                    <p className="text-sm text-green-700">{selectedReport.top_gainer?.change_percent ?? 'N/A'}</p>
                  </CardContent>
                </Card>
                <Card className="border border-red-200 bg-red-50/30 shadow-none">
                  <CardContent className="p-4">
                    <p className="text-[10px] tracking-[0.2em] uppercase text-red-700 mb-1">Top Loser</p>
                    <p className="text-lg font-light tracking-widest">{selectedReport.top_loser?.ticker ?? 'N/A'}</p>
                    <p className="text-sm text-red-700">{selectedReport.top_loser?.change_percent ?? 'N/A'}</p>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              {/* Per-stock Analysis */}
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-4">Stock Analysis</p>
                <div className="space-y-4">
                  {analyses.map((stock, idx) => (
                    <StockAnalysisCard key={stock?.ticker ?? idx} stock={stock} />
                  ))}
                </div>
              </div>

              {actionItems.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-3">Action Items</p>
                    <div className="space-y-2">
                      {actionItems.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-3 py-2">
                          <div className="w-5 h-5 flex items-center justify-center border border-primary/30 text-primary text-[10px] tracking-wider flex-shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          <p className="text-sm font-light leading-relaxed">{item}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Email Status */}
              {selectedReport.email_status && (
                <>
                  <Separator />
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <FiMail className="w-3 h-3" />
                    <span className="tracking-wider">Email: {selectedReport.email_status}</span>
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    )
  }

  // ---------------------------------------------------------------------------
  // Main Render
  // ---------------------------------------------------------------------------

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="border-b border-border bg-card">
          <div className="max-w-screen-xl mx-auto px-6 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FiActivity className="w-5 h-5 text-primary" />
              <h1 className="text-lg font-light tracking-[0.3em] uppercase">StockPulse</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-[10px] tracking-[0.15em] uppercase text-muted-foreground cursor-pointer">
                  Sample Data
                </Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-screen-xl mx-auto flex min-h-[calc(100vh-73px)]">
          {/* Sidebar */}
          <nav className="w-56 border-r border-border bg-card flex-shrink-0 hidden md:block">
            <div className="py-8 px-4 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveView(item.key)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                    activeView === item.key
                      ? 'text-primary bg-secondary border-l-2 border-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </div>

            {/* Agent Status */}
            <div className="px-4 mt-4">
              <Separator className="mb-4" />
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-3">Agent Status</p>
              <div className="flex items-center gap-2 px-2 py-2">
                <div className={`w-2 h-2 flex-shrink-0 ${activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <div>
                  <p className="text-[10px] tracking-wider text-foreground/80">Stock Analysis</p>
                  <p className="text-[9px] tracking-wide text-muted-foreground">
                    {activeAgentId ? 'Processing...' : 'Ready'}
                  </p>
                </div>
              </div>
            </div>
          </nav>

          {/* Mobile Nav */}
          <div className="md:hidden border-b border-border bg-card w-full fixed top-[73px] z-10">
            <div className="flex">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveView(item.key)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 text-[10px] tracking-[0.15em] uppercase transition-colors ${
                    activeView === item.key
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-muted-foreground'
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <main className="flex-1 p-6 md:p-8 md:pt-8 mt-[48px] md:mt-0 overflow-auto">
            {analysisLoading ? (
              <LoadingSkeleton />
            ) : (
              <>
                {activeView === 'dashboard' && renderDashboard()}
                {activeView === 'watchlist' && renderWatchlist()}
                {activeView === 'history' && renderHistory()}
              </>
            )}
          </main>
        </div>

        {/* Report Detail Dialog */}
        {renderReportDialog()}
      </div>
    </ErrorBoundary>
  )
}
