import { useEffect, useState } from 'react';
import { activityFor, TICK_MS, type Activity as ActivityModel, type ChatActivity, type Phase } from '@/lib/activity';
import { humanToolRow } from '@/lib/transcript';
import { AlertIcon, ChevronRightIcon, SpinnerIcon } from './components/icons';
import './activity.css';

export interface ActivityProps {
  /** What the background last said it was doing. 'idle' hides the line. */
  phase: Phase;
  tool?: string;
  detail?: string;
  iteration?: number;
  /** Date.now() timestamp of when the current run started. */
  startedAt: number | null;
  /** Date.now() timestamp of the last event of any kind from the port. */
  lastEventAt: number | null;
  /** Set once text has streamed in the current model phase. */
  writing?: boolean;
  /** Reasoning characters streamed in the current model phase. */
  thinkingChars?: number;
  /** The tail of that reasoning, shown in an inline T3-style collapsible thought block. */
  thinkingText?: string;
  /** Messages the user sent that have not entered the conversation yet. */
  queued?: number;
  /** The port went away mid-run. */
  disconnected?: boolean;
  /** The model request is being retried; the wait is counted down against this component's clock. */
  retry?: ChatActivity['retry'];
  onStop: () => void;
  onRetry: () => void;
  /** Offer Stop for the whole run (compact phone shell). */
  stopAlways?: boolean;
}

/**
 * Translate the state machine's internal phase/tool wording into T3 Code's calm, human inline
 * working status: "Working", "Thinking", "Reading page", "Finding elements #nav", etc.
 */
function displayLiveStatus(
  props: Pick<ActivityProps, 'phase' | 'tool' | 'detail' | 'writing' | 'thinkingChars'>,
  a: ActivityModel,
): { label: string; mono?: string; monoAfter?: boolean } {
  if (props.phase === 'tool' && props.tool) {
    const input: Record<string, unknown> = {};
    if (props.detail) {
      if (props.tool === 'wait_for') {
        const waited = props.detail.replace(/^waiting for\s+/i, '').trim();
        return { label: 'Waiting for', mono: waited || undefined, monoAfter: true };
      }
      if (/^[.#[:*]/.test(props.detail) && !/\s/.test(props.detail)) input.selector = props.detail;
      else input.description = props.detail;
    }
    const h = humanToolRow(props.tool, input, true);
    return { label: h.verb, mono: h.detail, monoAfter: true };
  }
  if (props.writing) return { label: 'Working' };
  if (props.thinkingChars) return { label: 'Thinking' };
  if (/still waiting/i.test(a.label)) return { label: 'Still working' };
  return { label: 'Working' };
}

export function Activity(props: ActivityProps) {
  const { phase, startedAt, lastEventAt, disconnected } = props;
  const showing = disconnected || phase !== 'idle';

  const [, setTick] = useState(0);
  useEffect(() => {
    if (!showing) return;
    const id = setInterval(() => setTick((n) => n + 1), TICK_MS);
    return () => clearInterval(id);
  }, [showing]);

  if (!showing) return null;

  const now = Date.now();
  const a = activityFor({
    phase,
    tool: props.tool,
    detail: props.detail,
    iteration: props.iteration,
    elapsed: startedAt == null ? 0 : now - startedAt,
    sinceLastEvent: lastEventAt == null ? 0 : now - lastEventAt,
    writing: props.writing,
    thinkingChars: props.thinkingChars,
    queued: props.queued,
    disconnected,
    retry: props.retry ? { ...props.retry, remainingMs: props.retry.until - now } : undefined,
  });
  if (!a) return null;

  const action = a.action ?? (props.stopAlways ? 'stop' : undefined);
  const thought = phase === 'model' && !disconnected ? props.thinkingText?.trim() : '';
  const activelyThinking = !!thought && !props.writing;
  const isLive = a.tone === 'live';
  const live = isLive ? displayLiveStatus(props, a) : null;
  const elapsed = a.segments[0];

  return (
    <div className="turn-live">
      {thought && (
        <details className={`thought-block${activelyThinking ? ' active' : ''}`} data-testid="activity-thinking">
          <summary>
            <span className="thought-caret" aria-hidden="true">
              <ChevronRightIcon />
            </span>
            <span className="thought-label">{activelyThinking ? 'Thinking' : 'Thought'}</span>
          </summary>
          <div className="thought-body">{thought}</div>
        </details>
      )}
      <div
        className={`activity${isLive ? '' : ` ${a.tone}`}`}
        role="status"
        aria-live="polite"
        data-phase={phase}
        data-tool={props.tool || undefined}
      >
        {isLive ? (
          <>
            <span className="activity-spinner" aria-hidden="true">
              <SpinnerIcon />
            </span>
            <span className="activity-label">{live?.label}</span>
            {live?.mono && <span className="activity-mono">{live.mono}</span>}
            {elapsed && (
              <span className="activity-seg" aria-label={`elapsed ${elapsed}`}>
                {elapsed}
              </span>
            )}
          </>
        ) : (
          <>
            <span className="activity-icon" aria-hidden="true">
              <AlertIcon />
            </span>
            <span className="activity-label">{a.label}</span>
            {a.segments.map((s) => (
              <span key={s} style={{ display: 'contents' }}>
                <span className="activity-sep">·</span>
                <span className="activity-seg">{s}</span>
              </span>
            ))}
          </>
        )}
        {action === 'stop' && (
          <button type="button" className="activity-action" onClick={props.onStop}>
            Stop
          </button>
        )}
        {action === 'retry' && (
          <button type="button" className="activity-action" onClick={props.onRetry}>
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
