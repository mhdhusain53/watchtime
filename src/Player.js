import { useMemo } from 'react';
import './Player.css';

function useVideoIdFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('v');
}

export default function Player() {
  const videoId = useVideoIdFromQuery();

  const embedSrc = useMemo(() => {
    if (!videoId) return '';
    const params = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      loop: '1',
      playlist: videoId,
      controls: '0',
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
    });
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  }, [videoId]);

  if (!videoId) {
    return (
      <div className="PlayerShell">
        <p className="PlayerText">Missing video id. Open this via the app.</p>
      </div>
    );
  }

  return (
    <div className="PlayerShell">
      <iframe
        className="PlayerFrame"
        src={embedSrc}
        title="Watchtime player"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
