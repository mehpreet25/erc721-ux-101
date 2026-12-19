import { useEffect, useMemo, useState } from "react";
import { candidateUrls } from "../lib/metadata";

interface NftImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function NftImage({ src, alt, className = "nft-image" }: NftImageProps) {
  const urls = useMemo(() => (src ? candidateUrls(src) : []), [src]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setIndex(0);
    setFailed(false);
  }, [src]);

  if (!src || failed || urls.length === 0) {
    return (
      <div className={`${className} nft-placeholder`} role="img" aria-label={alt}>
        <span>Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={urls[index]}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => {
        if (index + 1 < urls.length) {
          setIndex(index + 1);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}
