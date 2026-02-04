import React from 'react';
import { motion } from 'framer-motion';

interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular';
  animation?: 'pulse' | 'wave' | 'none';
}

const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '1rem',
  className = '',
  variant = 'rectangular',
  animation = 'pulse'
}) => {
  const baseClasses = 'bg-gray-200 dark:bg-gray-700';

  const variantClasses = {
    text: 'rounded',
    rectangular: 'rounded-lg',
    circular: 'rounded-full'
  };

  const animationClasses = {
    pulse: 'animate-pulse',
    wave: 'animate-pulse', // You can customize wave animation with CSS
    none: ''
  };

  const style = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height
  };

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${animationClasses[animation]} ${className}`}
      style={style}
    />
  );
};

// Skeleton group components for common layouts
export const SkeletonText: React.FC<Omit<SkeletonProps, 'variant' | 'height'>> = (props) => (
  <Skeleton {...props} variant="text" height="1rem" />
);

export const SkeletonAvatar: React.FC<Omit<SkeletonProps, 'variant'>> = ({ width = 40, height = 40, ...props }) => (
  <Skeleton {...props} variant="circular" width={width} height={height} />
);

export const SkeletonButton: React.FC<Omit<SkeletonProps, 'variant' | 'height'>> = (props) => (
  <Skeleton {...props} variant="rectangular" height="2.5rem" />
);

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 ${className}`}>
    <div className="space-y-4">
      <SkeletonText width="60%" />
      <SkeletonText width="80%" />
      <SkeletonText width="40%" />
      <div className="flex space-x-2">
        <Skeleton width={80} height={32} />
        <Skeleton width={60} height={32} />
      </div>
    </div>
  </div>
);

export const SkeletonList: React.FC<{ count?: number; className?: string }> = ({ count = 3, className = '' }) => (
  <div className={`space-y-4 ${className}`}>
    {Array.from({ length: count }).map((_, index) => (
      <motion.div
        key={index}
        className="flex items-center space-x-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.1 }}
      >
        <SkeletonAvatar width={48} height={48} />
        <div className="flex-1 space-y-2">
          <SkeletonText width="60%" />
          <SkeletonText width="40%" />
        </div>
        <Skeleton width={80} height={32} />
      </motion.div>
    ))}
  </div>
);

export default Skeleton;