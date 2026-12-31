import { useEffect, useRef, useState } from 'react';
import {
  enablePreferenceFromDialog,
  getAnalyticsStatus,
  hasPreferencePersistenceFailed,
  retryPreferenceOptOut,
  subscribeAnalyticsStatus,
  updateAnalyticsPreference,
} from './analytics';
import './styles.css';

const privacyCopy = (
  <>
    <h3>
      This website uses Microsoft Clarity to understand how visitors interact with the site and
      identify opportunities to improve the browsing experience.
    </h3>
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
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => subscribeAnalyticsStatus(setStatus), []);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const restore = () => {
      if (!dialog.open) triggerRef.current?.focus();
    };
    dialog.addEventListener('close', restore);
    return () => dialog.removeEventListener('close', restore);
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
        aria-labelledby="privacy-title"
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
      >
        <div className="privacy-dialog-inner">
          <div className="privacy-dialog-heading">
            <h2 id="privacy-title">Privacy &amp; Analytics</h2>
            <button
              ref={closeRef}
              className="privacy-close"
              type="button"
              aria-label="Close privacy and analytics dialog"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="privacy-copy">{privacyCopy}</div>
          <section className="analytics-preference" aria-labelledby="analytics-preference-title">
            <h3 id="analytics-preference-title">Website analytics</h3>
            <p>{statusMessage(status)}</p>
            {hasPreferencePersistenceFailed() && (
              <p role="alert">
                Your browser could not save this preference. Analytics remain off for this page
                only.
              </p>
            )}
            <p className="preference-scope">This preference applies to this browser and device.</p>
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
                    : updateAnalyticsPreference(false)
                }
              />
            </label>
            {status === 'checking' && (
              <button
                className="preference-disable"
                type="button"
                onClick={() => updateAnalyticsPreference(false)}
              >
                Turn analytics off
              </button>
            )}
            {hasPreferencePersistenceFailed() && (
              <button className="preference-disable" type="button" onClick={retryPreferenceOptOut}>
                Keep analytics off on this page
              </button>
            )}
          </section>
        </div>
      </dialog>
    </>
  );
}
