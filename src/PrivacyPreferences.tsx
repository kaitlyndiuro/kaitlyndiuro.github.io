import { useEffect, useRef, useState } from 'react';
import {
  disablePreferenceFromDialog,
  enablePreferenceFromDialog,
  getAnalyticsStatus,
  hasPreferencePersistenceFailed,
  subscribeAnalyticsStatus,
  takeDialogReopenRequest,
} from './analytics';

const privacyCopy = (
  <>
    <p>
      <strong>
        This website uses Microsoft Clarity to understand how visitors interact with the site and
        identify opportunities to improve the browsing experience.
      </strong>
    </p>
    <p>
      Analytics may include page views, approximate geographic location, referral sources, device
      and browser information, clicks, scrolling activity, cookies, heatmaps, and session
      recordings.
    </p>
    <p>
      Cloudflare is used to determine approximate visitor location and restrict analytics collection
      to visitors located in the United States.
    </p>
    <p>Analytics are not used for advertising or to intentionally identify individual visitors.</p>
    <p>
      You can disable optional analytics at any time using the privacy preferences below. Browser
      Global Privacy Control (GPC) signals are also respected.
    </p>
    <p>
      For additional information about how these service providers process data, please review their
      respective privacy policies:
    </p>
    <ul>
      <li>
        <a href="https://privacy.microsoft.com/privacystatement" target="_blank" rel="noreferrer">
          Microsoft Privacy Statement
        </a>
      </li>
      <li>
        <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">
          Cloudflare Privacy Policy
        </a>
      </li>
    </ul>
  </>
);

function statusMessage(status: ReturnType<typeof getAnalyticsStatus>) {
  switch (status) {
    case 'checking':
      return 'Checking whether optional analytics are available.';
    case 'enabled':
      return 'Analytics are allowed by your preference and available on this page.';
    case 'disabled':
      return 'Optional analytics are off for this browser and device.';
    case 'gpc':
      return 'Analytics are off because this browser sends a Global Privacy Control signal.';
    case 'region-blocked':
      return 'Analytics are unavailable in this region.';
    case 'error':
      return 'Analytics availability could not be checked. The website remains available.';
    case 'unavailable':
      return 'Optional analytics are currently unavailable.';
  }
}

export function PrivacyPreferences() {
  const [status, setStatus] = useState(getAnalyticsStatus());
  // Starts open if the page just reloaded because the visitor opted out here.
  const [open, setOpen] = useState(takeDialogReopenRequest);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  useEffect(() => subscribeAnalyticsStatus(setStatus), []);

  /*
   * showModal() is built into the browser. It keeps keyboard focus inside the dialog
   * and closes it on Escape, so no dialog library is needed.
   */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      /*
       * By default the browser focuses the close button and may outline it, as if the
       * visitor had chosen it. Focus the dialog itself instead, which has no outline.
       */
      dialog.focus();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  // However the dialog is closed, return focus to the button that opens it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const restore = () => {
      if (!dialog.open) triggerRef.current?.focus();
    };
    dialog.addEventListener('close', restore);
    return () => dialog.removeEventListener('close', restore);
  }, []);

  // Show the scroll hint only while some of the privacy text is still hidden below.
  const updateScrollHint = () => {
    const copy = copyRef.current;
    if (copy) setHasMoreBelow(copy.scrollHeight - copy.scrollTop - copy.clientHeight > 1);
  };

  // Check again when the text area changes size, such as when the dialog opens.
  useEffect(() => {
    if (!copyRef.current) return;
    const observer = new ResizeObserver(updateScrollHint);
    observer.observe(copyRef.current);
    return () => observer.disconnect();
  }, []);

  const preferenceDisabled =
    status === 'gpc' || status === 'region-blocked' || status === 'unavailable';
  const checked =
    status !== 'disabled' &&
    status !== 'gpc' &&
    status !== 'region-blocked' &&
    status !== 'unavailable';
  return (
    <>
      <button ref={triggerRef} type="button" className="privacy-link" onClick={() => setOpen(true)}>
        Privacy &amp; Analytics
      </button>
      <dialog
        ref={dialogRef}
        className="privacy-dialog"
        tabIndex={-1}
        aria-labelledby="privacy-title"
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <div className="privacy-dialog-inner">
          <div className="privacy-dialog-heading">
            <h2 id="privacy-title">Privacy &amp; Analytics</h2>
            <button
              className="privacy-close"
              type="button"
              aria-label="Close privacy and analytics dialog"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="privacy-copy-area">
            {/* Tab can stop here, so the arrow keys can scroll the text. */}
            <div
              ref={copyRef}
              className="privacy-copy"
              role="region"
              aria-label="Privacy details"
              tabIndex={0}
              onScroll={updateScrollHint}
            >
              {privacyCopy}
            </div>
            {hasMoreBelow && (
              <span className="privacy-scroll-hint" aria-hidden="true">
                Scroll for more ↓
              </span>
            )}
          </div>
          <section className="analytics-preference" aria-labelledby="analytics-preference-title">
            <h3 id="analytics-preference-title">Website analytics</h3>
            <p>This preference applies to this browser and device.</p>
            <p className="preference-status">{statusMessage(status)}</p>
            {hasPreferencePersistenceFailed() && (
              <p role="alert">
                Your browser could not save this preference. Analytics remain off for this page
                only.
              </p>
            )}
            <label className="preference-control">
              <span>Allow optional analytics</span>
              <input
                type="checkbox"
                role="switch"
                checked={checked}
                disabled={preferenceDisabled}
                onChange={(event) =>
                  event.currentTarget.checked
                    ? enablePreferenceFromDialog()
                    : disablePreferenceFromDialog()
                }
              />
            </label>
          </section>
        </div>
      </dialog>
    </>
  );
}
