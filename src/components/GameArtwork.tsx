import { useState, useEffect } from 'react';
import { Gamepad2 } from 'lucide-react';

interface GameArtworkProps {
  thumbnail?: string;
  fallbackImage: string;
  alt: string;
  className?: string;
}

export function GameArtwork({
  thumbnail,
  fallbackImage,
  alt,
  className = '',
}: GameArtworkProps) {
  const proxiedThumb = thumbnail
    ? `/api/retrogames/thumb?url=${encodeURIComponent(thumbnail)}`
    : null;

  const [src, setSrc] = useState<string>(proxiedThumb || fallbackImage);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    setExhausted(false);
    setSrc(proxiedThumb || fallbackImage);
  }, [proxiedThumb, fallbackImage]);

  const handleError = () => {
    if (src !== fallbackImage) {
      setSrc(fallbackImage);
    } else {
      setExhausted(true);
    }
  };

  if (exhausted) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C2029] via-[#151821] to-[#0F1115] text-neutral-400 ${className}`}
      >
        <Gamepad2 className="h-10 w-10 text-neutral-500 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium px-4 text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
}
