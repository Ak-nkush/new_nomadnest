import { useState, useRef, useEffect, useMemo } from 'react'
import { BADGE_CONFIG } from '../../utils/dashboardMeta'
import { useAuth } from '../../context/AuthContext'
import { connectionAPI, messageAPI, reviewAPI, safetyAPI } from '../../services/api'

const SECTION_TITLES = {
  requests: 'Connection Requests',
  messages: 'Messages',
  trips: 'My Trips',
  profile: 'My Profile',
  preferences: 'Travel Preferences',
  'account-settings': 'Account Settings',
  'safety-center': 'Safety Center',
}

const NOTIFICATION_META = {
  connection_request: { icon: 'Req', iconBg: 'bg-blue-50' },
  message: { icon: 'Msg', iconBg: 'bg-emerald-50' },
  trip_alert: { icon: 'SOS', iconBg: 'bg-red-50' },
  trip_reminder: { icon: 'Trip', iconBg: 'bg-orange-50' },
}

function formatTimeAgo(dateValue) {
  if (!dateValue) return 'Recently'
  const date = new Date(dateValue)
  const diffMs = Date.now() - date.getTime()
  const diffMin = Math.max(0, Math.floor(diffMs / 60000))

  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`

  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`

  const diffDay = Math.floor(diffHr / 24)
  if (diffDay === 1) return 'Yesterday'
  if (diffDay < 30) return `${diffDay}d ago`

  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function buildNotifications({ userId, requestsRes, chatsRes, alertsRes }) {
  const notifications = []

  const receivedRequests = requestsRes?.data?.received || []
  receivedRequests
    .filter((request) => request.status === 'pending')
    .forEach((request) => {
      const senderName = request.senderId?.name || 'A traveler'
      const destination = request.tripId?.destination || 'your trip'

      notifications.push({
        _id: `request-${request._id}`,
        type: 'connection_request',
        title: 'New connection request',
        body: `${senderName} wants to travel with you to ${destination}.`,
        time: formatTimeAgo(request.createdAt),
        sortAt: request.createdAt || request.updatedAt,
        read: false,
        action: 'requests',
      })
    })

  const chats = chatsRes?.data || []
  chats
    .filter((chat) => {
      const lastMessage = chat?.lastMessage
      const senderId = lastMessage?.senderId?._id || lastMessage?.senderId
      return lastMessage && senderId && senderId !== userId
    })
    .forEach((chat) => {
      const lastMessage = chat.lastMessage
      const otherParticipant = (chat.participants || []).find((participant) => participant?._id !== userId)
      const senderName = lastMessage?.senderId?.name || chat.groupName || otherParticipant?.name || 'A traveler'
      const messagePreview =
        lastMessage?.type === 'image'
          ? 'sent you an image.'
          : (lastMessage?.content || 'sent you a message.')

      notifications.push({
        _id: `message-${chat._id}-${lastMessage?._id || 'latest'}`,
        type: 'message',
        title: `New message from ${senderName}`,
        body: messagePreview,
        time: formatTimeAgo(lastMessage?.createdAt || chat.lastMessageAt),
        sortAt: lastMessage?.createdAt || chat.lastMessageAt,
        read: false,
        action: 'messages',
      })
    })

  const alerts = alertsRes?.data || []
  alerts
    .filter((alert) => !alert?.isCheckedIn)
    .forEach((alert) => {
      const destination = alert.tripId?.destination || 'your trip'
      const isMissed = Boolean(alert.alertSent)
      notifications.push({
        _id: `alert-${alert._id}`,
        type: isMissed ? 'trip_alert' : 'trip_reminder',
        title: isMissed ? 'Safety alert triggered' : 'Upcoming safety check-in',
        body: isMissed
          ? `Your emergency contact was alerted for your ${destination} trip.`
          : `Remember to check in for your ${destination} trip before ${new Date(alert.checkInTime).toLocaleString('en-IN')}.`,
        time: formatTimeAgo(alert.updatedAt || alert.createdAt || alert.checkInTime),
        sortAt: alert.updatedAt || alert.createdAt || alert.checkInTime,
        read: isMissed ? false : new Date(alert.checkInTime) > new Date(),
        action: 'safety-center',
      })
    })

  return notifications
    .sort((a, b) => new Date(b.sortAt || 0) - new Date(a.sortAt || 0))
    .slice(0, 30)
    .map((notification) => ({
      ...notification,
      ...(NOTIFICATION_META[notification.type] || { icon: 'Alert', iconBg: 'bg-sand-100' }),
    }))
}

function NotificationPanel({
  notifications,
  loading,
  error,
  onNavigate,
  onClose,
  onMarkOneRead,
  onMarkAllRead,
}) {
  const unreadCount = notifications.filter((notification) => !notification.read).length

  const handleClick = (notification) => {
    onMarkOneRead(notification._id)
    if (notification.action) {
      onNavigate?.(notification.action)
      onClose?.()
    }
  }

  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-xl sm:w-96">
      <div className="flex items-center justify-between border-b border-sand-100 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <p className="font-display text-sm font-bold text-forest-900">Notifications</p>
          {unreadCount > 0 && (
            <span className="rounded-full bg-rust-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="font-body text-xs font-medium text-rust-500 transition-colors hover:text-rust-600"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-96 divide-y divide-sand-100 overflow-y-auto">
        {loading ? (
          <div className="px-4 py-8 text-center">
            <p className="font-body text-sm text-sand-500">Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="px-4 py-8 text-center">
            <p className="font-body text-sm text-red-500">{error}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="font-body text-sm text-sand-500">No notifications right now.</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <button
              key={notification._id}
              onClick={() => handleClick(notification)}
              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-sand-50 ${!notification.read ? 'bg-sand-50/70' : ''}`}
            >
              <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${notification.iconBg}`}>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-forest-700">{notification.icon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className={`font-body text-xs leading-snug ${!notification.read ? 'font-semibold text-forest-900' : 'font-medium text-forest-700'}`}>
                  {notification.title}
                </p>
                <p className="mt-0.5 line-clamp-2 font-body text-xs leading-relaxed text-forest-600/70">
                  {notification.body}
                </p>
                <p className="mt-1 font-mono text-[10px] text-sand-400">{notification.time}</p>
              </div>
              {!notification.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rust-500" />}
            </button>
          ))
        )}
      </div>

      <div className="border-t border-sand-100 bg-sand-50/50 px-4 py-3">
        <p className="text-center font-body text-xs text-sand-400">Only the last 30 days of notifications are shown.</p>
      </div>
    </div>
  )
}

export default function DashboardNav({ activeSection, onMobileNav, onNavigate }) {
  const { user } = useAuth()
  const firstName = (user?.name || user?.fullName || 'Student').split(' ')[0]
  const isDiscover = activeSection === 'discover'

  const [showNotifications, setShowNotifications] = useState(false)
  const bellRef = useRef(null)
  const [trustScore, setTrustScore] = useState(null)
  const [trustBadgeKey, setTrustBadgeKey] = useState('buildingTrust')
  const [notifications, setNotifications] = useState([])
  const [loadingNotifications, setLoadingNotifications] = useState(true)
  const [notificationsError, setNotificationsError] = useState('')

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  )

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        const res = await reviewAPI.getMyTrustScore()
        const score = res?.data?.totalScore ?? res?.data?.total ?? res?.data?.score ?? null
        const badge = res?.data?.badge ?? null

        if (!mounted) return
        setTrustScore(score)
        if (badge) setTrustBadgeKey(badge)
      } catch {
        // Non-blocking: keep UI working without trust score
      }
    })()

    return () => {
      mounted = false
    }
  }, [user?._id])

  useEffect(() => {
    if (!user?._id) return

    let mounted = true

    const fetchNotifications = async () => {
      setLoadingNotifications(true)
      setNotificationsError('')

      try {
        const [requestsRes, chatsRes, alertsRes] = await Promise.all([
          connectionAPI.getRequests(),
          messageAPI.getChats(),
          safetyAPI.getAlerts(),
        ])

        if (!mounted) return

        setNotifications(
          buildNotifications({
            userId: user._id,
            requestsRes,
            chatsRes,
            alertsRes,
          })
        )
      } catch (err) {
        if (!mounted) return
        setNotificationsError(err.message || 'Could not load notifications')
      } finally {
        if (mounted) setLoadingNotifications(false)
      }
    }

    fetchNotifications()

    return () => {
      mounted = false
    }
  }, [user?._id])

  const trustBadge = BADGE_CONFIG[trustBadgeKey] || BADGE_CONFIG.buildingTrust

  useEffect(() => {
    if (!showNotifications) return

    const handler = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showNotifications])

  const markAllRead = () => {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
  }

  const markOneRead = (notificationId) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification._id === notificationId ? { ...notification, read: true } : notification
      )
    )
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between border-b border-sand-200 bg-white px-6"
      style={{ minHeight: '64px' }}
    >
      <div className="flex items-center gap-4 py-3">
        <button
          onClick={onMobileNav}
          className="shrink-0 text-forest-700 transition-colors hover:text-forest-900 lg:hidden"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {isDiscover ? (
          <div>
            <h1 className="font-display text-xl font-bold leading-tight text-forest-900">Welcome back, {firstName}</h1>
            <p className="mt-0.5 font-body text-xs text-forest-600/60">Here are your best travel companion matches today.</p>
          </div>
        ) : (
          <h1 className="font-display text-lg font-bold text-forest-900">{SECTION_TITLES[activeSection] || 'Dashboard'}</h1>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setShowNotifications((value) => !value)}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-sand-200 bg-sand-50 text-forest-700 transition-colors hover:bg-sand-100"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rust-500">
                <span className="font-mono text-[9px] font-black text-white">{unreadCount}</span>
              </span>
            )}
          </button>

          {showNotifications && (
            <NotificationPanel
              notifications={notifications}
              loading={loadingNotifications}
              error={notificationsError}
              onNavigate={onNavigate}
              onClose={() => setShowNotifications(false)}
              onMarkOneRead={markOneRead}
              onMarkAllRead={markAllRead}
            />
          )}
        </div>

        {isDiscover && (
          <div className="hidden min-w-[220px] items-center gap-3 rounded-2xl border border-sand-200 bg-sand-50 px-4 py-2.5 md:flex">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-forest-700 to-rust-500">
              <span className="font-mono text-sm font-black text-white">{trustScore ?? '--'}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center justify-between gap-3">
                <p className="font-mono text-[10px] leading-none text-sand-400">Trust Score</p>
                <p className="font-mono text-xs font-bold text-forest-900">{trustScore ?? '--'} / 100</p>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-forest-700 to-rust-500 transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, trustScore ?? 0))}%` }}
                />
              </div>
              <p className="mt-1 truncate font-body text-[11px] text-forest-600/70">{trustBadge.label}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
