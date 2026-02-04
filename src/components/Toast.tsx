import React from 'react';
import toast, { type Toast as ToastType } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  t: ToastType;
  variant?: ToastVariant;
  title?: string;
  message: string;
}

const Toast: React.FC<ToastProps> = ({ t, variant = 'info', title, message }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    warning: <AlertCircle className="w-5 h-5 text-yellow-500" />,
    info: <Info className="w-5 h-5 text-blue-500" />
  };

  const bgColors = {
    success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    error: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    warning: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
    info: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      className={`max-w-md w-full ${bgColors[variant]} border rounded-lg shadow-lg p-4`}
    >
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          {icons[variant]}
        </div>
        <div className="flex-1 min-w-0">
          {title && (
            <p className="text-sm font-medium text-gray-900 dark:text-white">
              {title}
            </p>
          )}
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {message}
          </p>
        </div>
        <button
          onClick={() => toast.dismiss(t.id)}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};

// Toast functions with consistent API
export const showToast = {
  success: (message: string, title?: string, duration?: number) =>
    toast.custom((t) => (
      <Toast t={t} variant="success" title={title} message={message} />
    ), { duration }),

  error: (message: string, title?: string, duration?: number) =>
    toast.custom((t) => (
      <Toast t={t} variant="error" title={title} message={message} />
    ), { duration }),

  warning: (message: string, title?: string, duration?: number) =>
    toast.custom((t) => (
      <Toast t={t} variant="warning" title={title} message={message} />
    ), { duration }),

  info: (message: string, title?: string, duration?: number) =>
    toast.custom((t) => (
      <Toast t={t} variant="info" title={title} message={message} />
    ), { duration }),

  promise: async <T,>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    },
    options?: {
      successTitle?: string;
      errorTitle?: string;
      duration?: number;
    }
  ) => {
    return toast.promise(promise, {
      loading: messages.loading,
      success: (data) => {
        const message = typeof messages.success === 'function' ? messages.success(data) : messages.success;
        showToast.success(message, options?.successTitle, options?.duration);
        return message;
      },
      error: (error) => {
        const message = typeof messages.error === 'function' ? messages.error(error) : messages.error;
        showToast.error(message, options?.errorTitle, options?.duration);
        return message;
      }
    });
  },

  dismiss: (toastId?: string) => toast.dismiss(toastId),

  dismissAll: () => toast.dismiss()
};

// Toast container component for custom positioning
export const ToastContainer: React.FC = () => {
  return (
    <div id="toast-container">
      {/* This is handled by react-hot-toast Toaster in main.tsx */}
    </div>
  );
};

export default Toast;