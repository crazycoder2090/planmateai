import React from 'react';
import { Bell, Check, X, AlertCircle, CheckCircle, Info, AlertTriangle, Wifi, WifiOff, FileText, Upload, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNotifications, Notification } from '@/contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';

interface NotificationDropdownProps {
  className?: string;
}

const getNotificationIcon = (notification: Notification) => {
  // First check for custom icon name
  if (notification.iconName) {
    switch (notification.iconName) {
      case 'wifi':
        return <Wifi className="w-4 h-4 text-green-500" />;
      case 'wifi-off':
        return <WifiOff className="w-4 h-4 text-red-500" />;
      case 'zap':
        return <div className="w-4 h-4 bg-gradient-to-br from-[#053d7b] to-[#fdbd28] rounded flex items-center justify-center"><div className="w-2 h-2 bg-white rounded" /></div>;
      case 'upload':
        return <Upload className="w-4 h-4 text-[#053d7b]" />;
      case 'download':
        return <Download className="w-4 h-4 text-green-500" />;
      case 'file-text':
        return <FileText className="w-4 h-4 text-[#053d7b]" />;
      case 'info':
        return <Info className="w-4 h-4 text-purple-500" />;
      case 'check-circle':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <Info className="w-4 h-4 text-[#053d7b]" />;
    }
  }
  
  // Fall back to type-based icons
  switch (notification.type) {
    case 'success':
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case 'error':
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    default:
      return <Info className="w-4 h-4 text-[#053d7b]" />;
  }
};

const getCategoryIcon = (category?: string) => {
  switch (category) {
    case 'backend':
      return <Wifi className="w-4 h-4" />;
    case 'upload':
      return <Upload className="w-4 h-4" />;
    case 'export':
      return <Download className="w-4 h-4" />;
    case 'project':
      return <FileText className="w-4 h-4" />;
    default:
      return <Info className="w-4 h-4" />;
  }
};

const NotificationItem: React.FC<{ notification: Notification }> = ({ notification }) => {
  const { markAsRead, removeNotification } = useNotifications();

  const handleMarkAsRead = () => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
  };

  const handleAction = () => {
    if (notification.onAction) {
      notification.onAction();
    }
    markAsRead(notification.id);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    removeNotification(notification.id);
  };

  return (
    <div
      className={`p-3 border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer ${
        !notification.read ? 'bg-[#053d7b]/5' : ''
      }`}
      onClick={handleMarkAsRead}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getNotificationIcon(notification)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={`text-sm font-medium ${!notification.read ? 'text-slate-900' : 'text-slate-700'}`}>
              {notification.title}
            </h4>
            {!notification.read && (
              <div className="w-2 h-2 bg-[#053d7b] rounded-full flex-shrink-0" />
            )}
            {notification.category && (
              <div className="flex items-center gap-1 text-xs text-slate-500">
                {getCategoryIcon(notification.category)}
              </div>
            )}
          </div>
          
          <p className="text-xs text-slate-600 mb-2 leading-relaxed">
            {notification.message}
          </p>
          
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
            </span>
            
            <div className="flex items-center gap-1">
              {notification.actionLabel && notification.onAction && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs text-[#053d7b] hover:text-[#042f5e]"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAction();
                  }}
                >
                  {notification.actionLabel}
                </Button>
              )}
              
              {!notification.persistent && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0 text-slate-400 hover:text-slate-600"
                  onClick={handleRemove}
                >
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ className = '' }) => {
  const { notifications, unreadCount, markAllAsRead, clearAllNotifications } = useNotifications();

  const hasNotifications = notifications.length > 0;
  const hasUnread = unreadCount > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={`relative ${className}`}>
          <Bell className="w-5 h-5 text-slate-600" />
          {hasUnread && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-hidden p-0">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-white sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Notifications</h3>
            <div className="flex items-center gap-2">
              {hasUnread && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs text-[#053d7b] hover:text-[#042f5e]"
                  onClick={markAllAsRead}
                >
                  <Check className="w-3 h-3 mr-1" />
                  Mark all read
                </Button>
              )}
              {hasNotifications && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs text-slate-500 hover:text-slate-700"
                  onClick={clearAllNotifications}
                >
                  <X className="w-3 h-3 mr-1" />
                  Clear all
                </Button>
              )}
            </div>
          </div>
          {hasUnread && (
            <p className="text-xs text-slate-500 mt-1">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-80 overflow-y-auto custom-scrollbar">
          {hasNotifications ? (
            notifications.map((notification) => (
              <NotificationItem key={notification.id} notification={notification} />
            ))
          ) : (
            <div className="p-8 text-center text-slate-500">
              <Bell className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-sm">No notifications</p>
              <p className="text-xs mt-1">You're all caught up!</p>
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
