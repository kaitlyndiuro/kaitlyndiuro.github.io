/*
 * The gatekeeper for Microsoft Clarity, which shows how people use the site.
 * Clarity loads only if every check passes. If anything fails or can't be
 * confirmed, analytics stay off and the site works normally.
 *
 * How it works, in order:
 * 1. initialize() runs when the page opens. It checks for a browser privacy
 *    signal, a saved opt-out and an unexpected URL, then asks a small Cloudflare
 *    Worker (analytics/worker.mjs) whether the visitor is in the United States.
 * 2. installClarity() adds Clarity's script to the page if everything passed.
 * 3. stopAnalytics() shuts everything down if the visitor opts out.
 *
 * The page is already usable while this happens in the background, so someone can
 * opt out partway through. That's why the checks are repeated between steps.
 */

export type AnalyticsStatus =
  'checking' | 'enabled' | 'disabled' | 'gpc' | 'unavailable' | 'region-blocked' | 'error';

type AnalyticsEvent =
  | 'resume_download'
  | 'linkedin_click'
  | 'menu_click'
  | 'playground_click'
  | 'project_link_click'
  | 'section_reached'
  | 'testimonial_browse'
  | 'testimonial_link_click';

const PREFERENCE_KEY = 'analytics-preference';
const REOPEN_DIALOG_KEY = 'reopen-privacy-dialog';
const WORKER_URL = 'https://portfolio-analytics-geo.kaitlyndiuro.workers.dev';
const PRODUCTION_ORIGIN = 'https://kaitlyndiuro.github.io';
const CLARITY_PROJECT_ID = 'znv5t31x2w';
// In-page navigation targets. Any other fragment, or any query string, keeps analytics off.
const SECTION_HASHES = new Set(['', '#top', '#main', '#experience', '#skills', '#education']);

let status: AnalyticsStatus = 'checking';
/*
 * Keeps analytics off for the rest of this page view, even if the browser
 * couldn't save the visitor's choice.
 */
let blockedInMemory = false;
/*
 * Turning analytics off changes this number, so a location check that's still
 * running can tell it's out of date and ignore its result. An on/off flag isn't
 * enough, because the visitor could opt out and back in before the check ends.
 */
let generation = 0;
let controller: AbortController | undefined;
// The check in progress or already finished, so calling it twice runs it once.
let initialization: Promise<void> | undefined;
let scriptInserted = false;
let clarityReady = false;
/*
 * True when the browser wouldn't save the choice, for example because storage
 * is blocked.
 */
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

function getPreference(): 'enabled' | 'disabled' | 'unavailable' {
  try {
    const value = localStorage.getItem(PREFERENCE_KEY);
    // No saved choice means the visitor hasn't opted out.
    if (value === null) return 'enabled';
    if (value === 'enabled' || value === 'disabled') return value;
    return 'unavailable';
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

/*
 * The checks that can be made without a network request. A newly loaded page
 * would reach the same answer.
 */
function failsLocalChecks() {
  return navigator.globalPrivacyControl === true || getPreference() !== 'enabled' || !isSafeUrl();
}

/*
 * Checked again at each step, because the answer can change while the location
 * check or Clarity's script is loading.
 */
function isBlocked() {
  return blockedInMemory || failsLocalChecks();
}

function callClarity(...args: unknown[]) {
  if (typeof window.clarity === 'function') window.clarity(...args);
}

/*
 * Deletes the cookies Clarity set on this site by expiring them. A cookie is only
 * deleted if its domain matches too, so each one is tried with and without it.
 */
function clearFirstPartyClarityCookies() {
  for (const name of ['_clck', '_clsk']) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${location.hostname}; SameSite=Lax`;
  }
}

/*
 * Step 3: turns analytics off, clears the cookies and reloads the page if Clarity
 * was already added. persist is true when the visitor opted out here, so the
 * choice needs saving. It's false for any other reason, such as an opt-out in
 * another tab.
 */
function stopAnalytics(persist: boolean) {
  blockedInMemory = true;
  generation += 1;
  controller?.abort();
  controller = undefined;
  initialization = undefined;
  if (persist) {
    try {
      localStorage.setItem(PREFERENCE_KEY, 'disabled');
    } catch {
      persistenceFailed = true;
    }
  }
  publish(blockedStatus());
  if (clarityReady) {
    callClarity('consentv2', { analytics_Storage: 'DENIED', ad_Storage: 'DENIED' });
  }
  clearFirstPartyClarityCookies();
  /*
   * A script that has already loaded can't be removed, so reloading the page is
   * what fully stops Clarity. If the choice couldn't be saved, don't reload: the
   * new page wouldn't know about it and would turn analytics back on.
   */
  if (scriptInserted && failsLocalChecks() && !pageReloadedForOptOut) {
    pageReloadedForOptOut = true;
    if (persist) requestDialogReopen();
    location.reload();
  }
}

// Step 2: adds Clarity's script to the page.
function installClarity() {
  if (scriptInserted || isBlocked()) return;
  scriptInserted = true;
  /*
   * Clarity's script takes a moment to load. Until then, this stand-in saves any
   * calls in a list, and Clarity processes them once it's ready.
   */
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
      stopAnalytics(false);
      return;
    }
    publish('enabled');
  };
  script.onerror = () => publish('error');
  document.head.appendChild(script);
}

/*
 * Step 1: runs the checks, from quickest to slowest. Each one that fails sets a
 * status, which the privacy dialog uses to explain why analytics are off.
 */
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
  if (preference === 'unavailable' || !isSafeUrl()) {
    publish('unavailable');
    return;
  }

  const currentGeneration = generation;
  const requestController = new AbortController();
  controller = requestController;
  // Give up after three seconds. If the Worker is slow or down, analytics stay off.
  const timeout = window.setTimeout(() => requestController.abort(), 3000);
  try {
    /*
     * GitHub Pages can't tell where a visitor is, so ask the Worker. It answers
     * only yes or no, so the location never reaches this page.
     */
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

/*
 * Records that something happened, such as a click on a LinkedIn link. The optional
 * detail says which one, such as 'footer'. Clarity saves it as a tag with the same name
 * as the event, so visits can be filtered by it.
 */
export function trackAnalyticsEvent(event: AnalyticsEvent, detail?: string) {
  if (!clarityReady || isBlocked()) return;
  callClarity('event', event);
  if (detail) callClarity('set', event, detail);
}

/*
 * The reload after opting out closes the privacy dialog. This leaves a note for
 * the new page to open it again, so the visitor can see their choice was saved.
 * The note lasts only for this tab.
 */
function requestDialogReopen() {
  try {
    sessionStorage.setItem(REOPEN_DIALOG_KEY, 'true');
  } catch {
    // The dialog just stays closed.
  }
}

// Reads the note and removes it, so the dialog reopens only once.
export function takeDialogReopenRequest() {
  try {
    const requested = sessionStorage.getItem(REOPEN_DIALOG_KEY) === 'true';
    sessionStorage.removeItem(REOPEN_DIALOG_KEY);
    return requested;
  } catch {
    return false;
  }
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

/*
 * Runs when another tab changes the saved choice, so opting out in one tab turns
 * analytics off in all of them.
 */
export function handleAnalyticsStorage(event: StorageEvent) {
  if (event.key === PREFERENCE_KEY && event.newValue === 'disabled') stopAnalytics(false);
}

/*
 * Runs when the visitor comes back to the page, in case something changed while
 * they were away.
 */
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
