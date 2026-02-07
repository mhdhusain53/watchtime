import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

function extractYouTubeVideoId(input) {
  if (!input) return null;

  try {
    const url = new URL(input);

    // youtu.be/<id>
    if (url.hostname === 'youtu.be') {
      const id = url.pathname.replace('/', '').trim();
      return id || null;
    }

    // youtube.com/watch?v=<id>
    const v = url.searchParams.get('v');
    if (v) return v;

    // youtube.com/embed/<id>
    // youtube.com/shorts/<id>
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIndex = parts.indexOf('embed');
    if (embedIndex !== -1 && parts[embedIndex + 1]) return parts[embedIndex + 1];

    const shortsIndex = parts.indexOf('shorts');
    if (shortsIndex !== -1 && parts[shortsIndex + 1]) return parts[shortsIndex + 1];

    return null;
  } catch {
    // Not a valid URL
    return null;
  }
}

function App() {
  const [link, setLink] = useState('');
  const [videoId, setVideoId] = useState(null);
  const [error, setError] = useState('');
  const playerWindowRef = useRef(null);

  // NEW: manage YT API + 20 players
  const ytReadyRef = useRef(false);
  const playersRef = useRef([]); // YT.Player instances
  const containerIds = useMemo(
    () => Array.from({ length: 20 }, (_, i) => `yt-player-${i}`),
    []
  );

  const embedSrc = useMemo(() => {
    if (!videoId) return '';
    const params = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      loop: '1',
      playlist: videoId, // required for looping a single video
      controls: '0',
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      enablejsapi: '1',
    });
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  }, [videoId]);

  // CHANGED: keep single-page; no popup
  function openOrUpdatePlayerWindow(id) {
    // Intentionally no-op: modern browsers throttle background windows/tabs,
    // so keep everything on this single page.
    void id;
  }

  // NEW: load YouTube IFrame API once
  useEffect(() => {
    if (window.YT?.Player) {
      ytReadyRef.current = true;
      return;
    }

    const existing = document.querySelector('script[data-yt-iframe-api="true"]');
    if (existing) return;

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.dataset.ytIframeApi = 'true';
    document.body.appendChild(tag);

    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      ytReadyRef.current = true;
      if (typeof prev === 'function') prev();
    };
  }, []);

  // NEW: create/update 20 YT players when ready + videoId present
  useEffect(() => {
    if (!videoId) return;
    if (!ytReadyRef.current || !window.YT?.Player) return;

    // destroy old players
    playersRef.current.forEach((p) => {
      try {
        p?.destroy?.();
      } catch {
        // ignore
      }
    });
    playersRef.current = [];

    // create new players
    playersRef.current = containerIds.map((containerId) => {
      return new window.YT.Player(containerId, {
        videoId,
        playerVars: {
          autoplay: 1,
          mute: 1,
          loop: 1,
          playlist: videoId,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          // enablejsapi implied when using API
        },
        events: {
          onReady: (e) => {
            try {
              e.target.mute();
              e.target.playVideo();
            } catch {
              // ignore
            }
          },
          onStateChange: (e) => {
            const YTState = window.YT?.PlayerState;
            if (!YTState) return;

            if (e.data === YTState.ENDED) {
              // More reliable looping than relying on playerVars alone
              try {
                e.target.seekTo(0, true);
                e.target.playVideo();
              } catch {
                // ignore
              }
              return;
            }

            if (e.data === YTState.PAUSED) {
              try {
                e.target.playVideo();
              } catch {
                // ignore
              }
            }
          },
        },
      });
    });

    return () => {
      playersRef.current.forEach((p) => {
        try {
          p?.destroy?.();
        } catch {
          // ignore
        }
      });
      playersRef.current = [];
    };
  }, [videoId, containerIds]);

  // NEW: best-effort resume when tab becomes visible / window focused
  useEffect(() => {
    function resumeAll() {
      playersRef.current.forEach((p) => {
        try {
          p?.mute?.();
          p?.playVideo?.();
        } catch {
          // ignore
        }
      });
    }

    function onVisibility() {
      if (document.visibilityState === 'visible') resumeAll();
    }

    window.addEventListener('focus', resumeAll);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('focus', resumeAll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  function onSubmit(e) {
    e.preventDefault();
    const id = extractYouTubeVideoId(link.trim());
    if (!id) {
      setVideoId(null);
      setError('Please enter a valid YouTube link.');
      return;
    }
    setError('');
    setVideoId(id);

    openOrUpdatePlayerWindow(id);
  }

  return (
    <div className="App">
      <div className="container">
        <h1 className="title">Watchtime</h1>

        <form className="form" onSubmit={onSubmit}>
          <label className="label" htmlFor="ytlink">
            YouTube link
          </label>

          <div className="row">
            <input
              id="ytlink"
              className="input"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
              autoComplete="off"
            />
            <button className="button" type="submit">
              Submit
            </button>
          </div>

          {error ? <div className="error" role="alert">{error}</div> : null}
        </form>

        {videoId ? (
          <div className="grid" aria-label="video-grid">
            {Array.from({ length: 20 }).map((_, i) => (
              <div className="cell" key={i}>
                {/* CHANGED: API-controlled player mount point */}
                <div
                  className="frame"
                  id={containerIds[i]}
                  aria-label={`YouTube player ${i + 1}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="hint">Enter a YouTube link, submit, and 20 muted looping players will appear.</p>
        )}
      </div>
    </div>
  );
}

export default App;
