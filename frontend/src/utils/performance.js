import React from 'react';

// Performance optimization utilities

// Debounce utility for performance optimization
export function debounce(func, wait, immediate = false) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      timeout = null;
      if (!immediate) func(...args);
    };
    const callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func(...args);
  };
}

// Throttle utility for performance optimization
export function throttle(func, limit) {
  let inThrottle;
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Memoization utility
export function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

// Lazy loading utility for components
export function lazyLoad(componentImport) {
  return React.lazy(componentImport);
}

// Performance monitoring
export class PerformanceMonitor {
  static marks = new Map();
  
  static mark(name) {
    this.marks.set(name, performance.now());
  }
  
  static measure(name, startMark) {
    if (this.marks.has(startMark)) {
      const duration = performance.now() - this.marks.get(startMark);
      console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
      return duration;
    }
    return 0;
  }
  
  static logMemoryUsage() {
    if (performance.memory) {
      const memory = performance.memory;
      console.log(`[Memory] Used: ${(memory.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB, Total: ${(memory.totalJSHeapSize / 1024 / 1024).toFixed(2)}MB`);
    }
  }
}

// Virtual scroll helper for large lists
export function calculateVisibleItems(items, containerHeight, itemHeight, scrollTop) {
  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(
    startIndex + Math.ceil(containerHeight / itemHeight) + 1,
    items.length
  );
  
  return {
    startIndex,
    endIndex,
    visibleItems: items.slice(startIndex, endIndex),
    offsetY: startIndex * itemHeight
  };
}

// Image optimization utility
export function optimizeImage(src, options = {}) {
  const { width, height, quality = 80, format = 'webp' } = options;
  
  if (!src) return src;
  
  // If it's already an optimized URL, return as is
  if (src.includes('?')) return src;
  
  const params = new URLSearchParams();
  if (width) params.append('w', width);
  if (height) params.append('h', height);
  params.append('q', quality);
  params.append('f', format);
  
  return `${src}?${params.toString()}`;
}

// Bundle size optimization
export const preloadCriticalResources = (resources) => {
  resources.forEach(resource => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = resource.url;
    
    if (resource.type === 'script') {
      link.as = 'script';
    } else if (resource.type === 'style') {
      link.as = 'style';
    } else if (resource.type === 'font') {
      link.as = 'font';
      link.crossOrigin = 'anonymous';
    }
    
    document.head.appendChild(link);
  });
};

// Error boundary for performance monitoring
export class PerformanceErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError(error) {
    console.error('[Performance Error]', error);
    return { hasError: true };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('[Performance Error Info]', errorInfo);
    // Log error to monitoring service
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || React.createElement('div', null, 'Something went wrong.');
    }
    return this.props.children;
  }
}
