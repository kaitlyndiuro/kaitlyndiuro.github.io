// Decides whether Microsoft Clarity may load, and turns it off again when a
// visitor opts out. Every check has to pass first. If anything fails or can't be
// confirmed, analytics stay off.

export type AnalyticsStatus =
  'checking' | 'enabled' | 'disabled' | 'gpc' | 'unavailable' | 'region-blocked' | 'error';

type AnalyticsEvent = 'resume_download' | 'linkedin_click' | 'testimonial_link_click';

const PREFERENCE_KEY = 'analytics-preference';
const WORKER_URL = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';
const PRODUCTION_ORIGIN = 'https://kaitlyndiuro.github.io';
const CLARITY_PROJECT_ID = 'znv5t31x2w';
// In-page navigation targets. Any other fragment, or any query string, keeps analytics off.
const SECTION_HASHES = new Set(['', '#top', '#main', '#experience', '#skills', '#education']);

let status: AnalyticsStatus = 'checking';
// Keeps analytics off for the rest of this page view, even if the browser
// couldn't save the visitor's choice.
let blockedInMemory = false;
// Goes up by one each time analytics are turned off. A location check that
// started earlier compares its saved number to this one, so a late "yes" can't
// turn analytics back on.
let generation = 0;
let controller: AbortController | undefined;
// The check in progress or already finished, so calling it twice runs it once.
let initialization: Promise<void> | undefined;
let scriptInserted = false;
let clarityReady = false;
// True when the browser wouldn't save the choice, for example because storage
// is blocked.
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

// Saves the new status and tells the privacy dialog, so its text stays current.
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
    // No saved choice means the visitor hasn't opted out.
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

// The checks that can be made without a network request. They run again at each
// step, because the answer can change while the location check is waiting.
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

// Deletes the cookies Clarity set on this site by expiring them. A cookie is only
// deleted if its domain matches too, so each one is tried with and without it.
function clearFirstPartyClarityCookies() {
  for (const name of ['_clck', '_clsk']) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}; SameSite=Lax`;
  }
}

// Turns analytics off. persist is true when the visitor opted out here, so the
// choice needs saving. It's false for any other reason, such as an opt-out in
// another tab.
function stopAnalytics(persist: boolean) {
  blockedInMemory = true;
  generation += 1;
  controller?.abort();
  controller = undefined;
  initialization = undefined;
  publish('disabled');
  // Reload only if the choice is saved. Otherwise the new page wouldn't know about
  // it and would turn analytics back on.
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
  }
  clearFirstPartyClarityCookies();
  // A script that has already loaded can't be removed, so reloading the page is
  // what fully stops Clarity.
  if (scriptInserted && canReload && !pageReloadedForOptOut) {
    pageReloadedForOptOut = true;
    location.reload();
  }
}

function installClarity() {
  if (scriptInserted || isBlocked()) return;
  scriptInserted = true;
  // Clarity's script takes a moment to load. Until then, this stand-in saves any
  // calls in a list, and Clarity processes them once it's ready.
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
    // The visitor may have opted out while the script was loading.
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
  // Only run on the live site, never in local development.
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
  // Give up on the location check after three seconds.
  const timeout = window.setTimeout(() => requestController.abort(), 3000);
  try {
    const response = await fetch(WORKER_URL, {
      method: 'GET',
      // Send no cookies or referrer, and always ask for a fresh answer.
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
    // Only an exact true counts as a yes. Anything unexpected counts as a no.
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
    // If the number changed, analytics were turned off and the status is already set.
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

export function disablePreferenceFromDialog() {
  stopAnalytics(true);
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

export function hasPreferencePersistenceFailed() {
  return persistenceFailed;
}

// Runs when another tab changes the saved choice, so opting out in one tab turns
// analytics off in all of them.
export function handleAnalyticsStorage(event: StorageEvent) {
  if (event.key === PREFERENCE_KEY && event.newValue === 'disabled') stopAnalytics(false);
}

// Runs when the visitor comes back to the page, in case something changed while
// they were away.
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
