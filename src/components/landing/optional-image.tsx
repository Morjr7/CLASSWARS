import { useEffect, useRef, useState } from "react";

/** Optional artwork for the public page only. Failed images reserve no space. */
export function OptionalImage({
  src,
  alt,
  className,
  sizes,
  priority = false,
  mobileSrc,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  mobileSrc?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A cached image may finish before hydration attaches the event handlers.
    if (image.current?.complete) {
      if (image.current.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    }
  }, [src, mobileSrc]);
  if (failed) return null;
  return (
    <picture className={`cw-optional-image ${className ?? ""}`} data-loaded={loaded}>
      {mobileSrc && <source media="(max-width: 767px)" srcSet={mobileSrc} type="image/webp" />}
      <source srcSet={src} type="image/webp" />
      <img
        ref={image}
        src={src}
        alt={alt}
        sizes={sizes}
        width={priority ? 1600 : 800}
        height={priority ? 900 : 1000}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </picture>
  );
}
