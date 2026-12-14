import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router'
import {
  Bell,
  Check,
  Trash2,
  CalendarCheck,
  CalendarX,
  FileText,
  Clock,
  MessageCircle,
  Inbox,
} from 'lucide-react'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useClearAllNotifications,
  useDeleteNotification,
} from '../hooks/useNotifications'
import type { Notification, NotificationType } from '../types/notification'

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffSecs = Math.floor(diffMs / 1000)
    const diffMins = Math.floor(diffSecs / 60)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffSecs < 60) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  } catch {
    return dateString
  }
}

export function NotificationsPage() {
  const navigate = useNavigate()
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'read'>('all')

  const { data: notificationsData, isLoading } = useNotifications()
  const markAsReadMutation = useMarkNotificationAsRead()
  const markAllReadMutation = useMarkAllNotificationsAsRead()
  const clearAllMutation = useClearAllNotifications()
  const deleteNotificationMutation = useDeleteNotification()

  const allNotifications = notificationsData?.notifications || []
  const unreadCount = notificationsData?.unreadCount ?? 0

  const filteredNotifications = useMemo(() => {
    if (filterTab === 'unread') {
      return allNotifications.filter((n) => !n.isRead)
    }
    if (filterTab === 'read') {
      return allNotifications.filter((n) => n.isRead)
    }
    return allNotifications
  }, [allNotifications, filterTab])

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.isRead) {
      await markAsReadMutation.mutateAsync(notif._id)
    }
    if (notif.link) {
      navigate(notif.link)
    }
  }

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'AppointmentConfirmed':
      case 'DoctorApproval':
        return <CalendarCheck className="size-4 text-blue-600" />
      case 'AppointmentCancelled':
        return <CalendarX className="size-4 text-rose-600" />
      case 'AppointmentReminder':
        return <Clock className="size-4 text-amber-600" />
      case 'NewMedicalReport':
        return <FileText className="size-4 text-teal-600" />
      case 'VisitCompleted':
      default:
        return <Bell className="size-4 text-blue-600" />
    }
  }

  const getIconBackground = (type: NotificationType) => {
    switch (type) {
      case 'AppointmentCancelled':
        return 'bg-rose-50 border-rose-100'
      case 'AppointmentReminder':
        return 'bg-amber-50 border-amber-100'
      case 'NewMedicalReport':
        return 'bg-teal-50 border-teal-100'
      default:
        return 'bg-blue-50 border-blue-100'
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/50 py-4 sm:py-6">
      {/* MAIN NOTIFICATIONS WORKSPACE */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Header matching mockup */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
            <p className="text-xs text-slate-500 mt-0.5">Stay up to date with your health activity</p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Header Bell with Badge */}
            <div className="relative p-2 rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs">
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 size-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow-xs">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>

            {/* Mark All Read Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void markAllReadMutation.mutateAsync()}
              disabled={unreadCount === 0 || markAllReadMutation.isPending}
              className="h-9 px-3 text-xs font-medium border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl"
            >
              <Check className="size-3.5 mr-1.5 text-slate-500" />
              Mark all read
            </Button>

            {/* Clear All Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void clearAllMutation.mutateAsync()}
              disabled={allNotifications.length === 0 || clearAllMutation.isPending}
              className="h-9 px-3 text-xs font-medium border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-xl"
            >
              <Trash2 className="size-3.5 mr-1.5" />
              Clear all
            </Button>
          </div>
        </div>

        {/* Filter Tabs matching mockup (All, Unread {count}, Read) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterTab('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filterTab === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>

          <button
            onClick={() => setFilterTab('unread')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              filterTab === 'unread'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  filterTab === 'unread' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setFilterTab('read')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filterTab === 'read'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Read
          </button>
        </div>

        {/* Notifications List Container */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-start gap-4">
                  <Skeleton className="size-2 rounded-full mt-2" />
                  <Skeleton className="size-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="size-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Inbox className="size-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No notifications</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {filterTab === 'unread'
                  ? 'You are all caught up! No unread notifications.'
                  : 'There are currently no notifications in your activity feed.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredNotifications.map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`group px-5 py-4 flex items-start gap-3.5 transition-colors cursor-pointer hover:bg-slate-50/80 ${
                    !notif.isRead ? 'bg-blue-50/20' : 'bg-white'
                  }`}
                >
                  {/* Unread Blue Dot Indicator */}
                  <div className="pt-2.5 shrink-0">
                    <div
                      className={`size-2 rounded-full transition-all ${
                        !notif.isRead ? 'bg-blue-600 ring-4 ring-blue-100' : 'bg-transparent'
                      }`}
                    />
                  </div>

                  {/* Circular Category Icon */}
                  <div
                    className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${getIconBackground(
                      notif.type,
                    )}`}
                  >
                    {getNotificationIcon(notif.type)}
                  </div>

                  {/* Text Details */}
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-sm truncate ${
                          !notif.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      <span className="text-[11px] text-slate-400 shrink-0 font-medium">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed pr-2">{notif.message}</p>
                  </div>

                  {/* Hover Actions: Mark Read / Delete */}
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity pt-1 shrink-0">
                    {!notif.isRead && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          void markAsReadMutation.mutateAsync(notif._id)
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                        title="Mark as read"
                      >
                        <Check className="size-3.5" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        void deleteNotificationMutation.mutateAsync(notif._id)
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100"
                      title="Remove notification"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Floating Chat / Help Widget in Bottom-Right (Matching mockup blue bubble) */}
      <button
        onClick={() => navigate('/appointments')}
        aria-label="Open Medical Assistant or Schedule"
        className="fixed bottom-6 right-6 size-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/30 transition-transform hover:scale-105 active:scale-95 z-30"
      >
        <MessageCircle className="size-6" />
      </button>
    </div>
  )
}

export default NotificationsPage
