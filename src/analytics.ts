export type AnalyticsStatus =
  'checking' | 'enabled' | 'disabled' | 'gpc' | 'unavailable' | 'region-blocked' | 'error';

type AnalyticsEvent =
  'resume_download' | 'resume_view' | 'linkedin_click' | 'email_click' | 'testimonial_link_click';

const PREFERENCE_KEY = 'analytics-preference';
const WORKER_URL = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';
const PRODUCTION_ORIGIN = 'https://kaitlyndiuro.github.io';
const CLARITY_PROJECT_ID = 'znv5t31x2w';
// In-page navigation targets. Any other fragment, or any query string, keeps analytics off.
const SECTION_HASHES = new Set(['', '#top', '#main', '#experience', '#skills', '#education']);

let status: AnalyticsStatus = 'checking';
let blockedInMemory = false;
let generation = 0;
let controller: AbortController | undefined;
let initialization: Promise<void> | undefined;
let scriptInserted = false;
let clarityReady = false;
let persistenceFailed = false;
let pageReloadedForOptOut = false;
const statusListeners = new Set<(value: AnalyticsStatus) => void>();

declare global {
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

function publish(next: AnalyticsStatus) {
  status = next;
  statusListeners.forEach((listener) => listener(next));
}

function blockedStatus(): AnalyticsStatus {
  if (persistenceFailed) return 'unavailable';
  return navigator.globalPrivacyControl === true ? 'gpc' : 'disabled';
}

export function subscribeAnalyticsStatus(listener: (value: AnalyticsStatus) => void) {
  statusListeners.add(listener);
  listener(status);
  return () => {
    statusListeners.delete(listener);
  };
}

export function getAnalyticsStatus() {
  return status;
}

function getPreference(): 'enabled' | 'disabled' | 'unknown' | 'unavailable' {
  try {
    const value = localStorage.getItem(PREFERENCE_KEY);
    if (value === null) return 'enabled';
    if (value === 'enabled' || value === 'disabled') return value;
    return 'unknown';
  } catch {
    return 'unavailable';
  }
}

function isSafeUrl() {
  return (
    location.origin === PRODUCTION_ORIGIN &&
    location.search.length === 0 &&
    SECTION_HASHES.has(location.hash)
  );
}

function isBlocked() {
  return (
    blockedInMemory ||
    navigator.globalPrivacyControl === true ||
    getPreference() !== 'enabled' ||
    !isSafeUrl()
  );
}

function callClarity(...args: unknown[]) {
  if (typeof window.clarity === 'function') window.clarity(...args);
}

function clearFirstPartyClarityCookies() {
  for (const name of ['_clck', '_clsk']) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}; SameSite=Lax`;
  }
}

function stopAnalytics(persist: boolean) {
  blockedInMemory = true;
  generation += 1;
  controller?.abort();
  controller = undefined;
  initialization = undefined;
  publish('disabled');
  let canReload = !persist;
  if (persist) {
    try {
      localStorage.setItem(PREFERENCE_KEY, 'disabled');
      canReload = true;
    } catch {
      persistenceFailed = true;
      publish('unavailable');
    }
  }
  if (clarityReady) {
    callClarity('consentv2', { analytics_Storage: 'DENIED', ad_Storage: 'DENIED' });
    clearFirstPartyClarityCookies();
  }
  if (scriptInserted && canReload && !pageReloadedForOptOut) {
    pageReloadedForOptOut = true;
    location.reload();
  }
}

function installClarity() {
  if (scriptInserted || isBlocked()) return;
  scriptInserted = true;
  const queue: unknown[][] = [];
  const clarity = (...args: unknown[]) => {
    queue.push(args);
  };
  Object.assign(clarity, { q: queue });
  window.clarity = clarity;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`;
  script.onload = () => {
    clarityReady = true;
    if (isBlocked()) {
      callClarity('consentv2', { analytics_Storage: 'DENIED', ad_Storage: 'DENIED' });
      clearFirstPartyClarityCookies();
      publish('disabled');
      if (pageReloadedForOptOut) return;
      if (
        getPreference() === 'disabled' ||
        navigator.globalPrivacyControl === true ||
        blockedInMemory
      ) {
        pageReloadedForOptOut = true;
        location.reload();
      }
      return;
    }
    publish('enabled');
  };
  script.onerror = () => publish('error');
  document.head.appendChild(script);
}

async function initialize() {
  if (import.meta.env?.PROD !== true || location.origin !== PRODUCTION_ORIGIN) {
    publish('unavailable');
    return;
  }
  if (navigator.globalPrivacyControl === true) {
    publish('gpc');
    return;
  }
  const preference = getPreference();
  if (preference === 'disabled') {
    publish('disabled');
    return;
  }
  if (preference === 'unavailable' || preference === 'unknown') {
    publish('unavailable');
    return;
  }
  if (!isSafeUrl()) {
    publish('unavailable');
    return;
  }

  const currentGeneration = generation;
  const requestController = new AbortController();
  controller = requestController;
  const timeout = window.setTimeout(() => requestController.abort(), 3000);
  try {
    const response = await fetch(WORKER_URL, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: requestController.signal,
    });
    if (currentGeneration !== generation || isBlocked()) {
      publish(blockedStatus());
      return;
    }
    if (!response.ok) {
      publish('error');
      return;
    }
    const result: unknown = await response.json();
    if (currentGeneration !== generation || isBlocked()) {
      publish(blockedStatus());
      return;
    }
    const allowed =
      typeof result === 'object' &&
      result !== null &&
      'analyticsAllowed' in result &&
      (result as { analyticsAllowed: unknown }).analyticsAllowed === true;
    if (!allowed) {
      publish('region-blocked');
      return;
    }
    if (currentGeneration !== generation || isBlocked()) {
      publish(blockedStatus());
      return;
    }
    installClarity();
  } catch {
    if (currentGeneration === generation) publish('error');
  } finally {
    window.clearTimeout(timeout);
    if (controller === requestController) controller = undefined;
  }
}

export function initializeAnalytics() {
  if (!initialization) initialization = initialize();
  return initialization;
}

export function trackAnalyticsEvent(event: AnalyticsEvent) {
  if (!clarityReady || isBlocked()) return;
  callClarity('event', event);
}

export function updateAnalyticsPreference(enabled: boolean) {
  if (!enabled) {
    stopAnalytics(true);
    return;
  }
  blockedInMemory = false;
  try {
    localStorage.setItem(PREFERENCE_KEY, 'enabled');
    location.reload();
  } catch {
    blockedInMemory = true;
    persistenceFailed = true;
    publish('unavailable');
  }
}

export function enablePreferenceFromDialog() {
  blockedInMemory = false;
  try {
    localStorage.setItem(PREFERENCE_KEY, 'enabled');
    initialization = undefined;
    publish('checking');
    void initializeAnalytics();
  } catch {
    blockedInMemory = true;
    persistenceFailed = true;
    publish('unavailable');
  }
}

export function retryPreferenceOptOut() {
  blockedInMemory = true;
  generation += 1;
  controller?.abort();
  controller = undefined;
  publish('unavailable');
}

export function hasPreferencePersistenceFailed() {
  return persistenceFailed;
}

export function handleAnalyticsStorage(event: StorageEvent) {
  if (event.key === PREFERENCE_KEY && event.newValue === 'disabled') stopAnalytics(false);
}

export function recheckAnalytics() {
  if (navigator.globalPrivacyControl === true && status !== 'gpc') {
    stopAnalytics(false);
    publish('gpc');
    return;
  }
  if (getPreference() === 'disabled' && status !== 'disabled') {
    stopAnalytics(false);
    return;
  }
  if (!isSafeUrl() && status === 'enabled') stopAnalytics(false);
}
