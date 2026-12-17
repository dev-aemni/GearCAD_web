import { useState, useEffect } from 'react';

export type DetectedPlatform = 'desktop' | 'mobile' | 'tablet';

export interface DeviceInfo {
  platform: DetectedPlatform;
  isDesktop: boolean;
  isMobile: boolean;
  isTouch: boolean;
  hasFinePointer: boolean;
  screenWidth: number;
}

/**
 * Internally detects if the runtime device is Desktop, Mobile, or Tablet
 */
export function detectDeviceInternally(): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      platform: 'desktop',
      isDesktop: true,
      isMobile: false,
      isTouch: false,
      hasFinePointer: true,
      screenWidth: 1920,
    };
  }

  const userAgent = navigator.userAgent || '';
  const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  const isTabletUA = /iPad|Tablet|(Android(?!.*Mobile))/i.test(userAgent);
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const hasFinePointer = window.matchMedia ? window.matchMedia('(pointer: fine)').matches : true;
  const screenWidth = window.innerWidth;

  let platform: DetectedPlatform = 'desktop';

  if (isMobileUA || screenWidth < 768) {
    platform = 'mobile';
  } else if (isTabletUA || (isTouch && screenWidth < 1024)) {
    platform = 'tablet';
  } else {
    platform = 'desktop';
  }

  const isDesktop = platform === 'desktop';
  const isMobile = platform === 'mobile' || platform === 'tablet';

  return {
    platform,
    isDesktop,
    isMobile,
    isTouch,
    hasFinePointer,
    screenWidth,
  };
}

/**
 * React hook for responsive device detection with live window resize tracking
 */
export function useDeviceDetect() {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>(() => detectDeviceInternally());
  const [userModeOverride, setUserModeOverride] = useState<'auto' | 'desktop' | 'mobile'>('auto');

  useEffect(() => {
    const handleResize = () => {
      setDeviceInfo(detectDeviceInternally());
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Effective mode considers user manual override if set, otherwise internal auto-detection
  const effectiveIsDesktop = userModeOverride === 'desktop' ? true : userModeOverride === 'mobile' ? false : deviceInfo.isDesktop;
  const effectiveIsMobile = !effectiveIsDesktop;

  return {
    ...deviceInfo,
    effectiveIsDesktop,
    effectiveIsMobile,
    userModeOverride,
    setUserModeOverride,
  };
}
