import type {CSSProperties} from 'react';
import {Img, staticFile} from 'remotion';

export type AssetFit = 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
export type AssetSrcType = 'static' | 'url';

export type AssetProps = {
  src: string;
  srcType?: AssetSrcType;
  alt?: string;
  fit?: AssetFit;
  style?: CSSProperties;
};

const isRemoteSrc = (src: string) => /^https?:\/\//i.test(src) || /^data:/i.test(src);

export const Asset: React.FC<AssetProps> = ({src, srcType = 'static', alt = '', fit = 'contain', style}) => {
  const resolvedSrc = srcType === 'static' && !isRemoteSrc(src) ? staticFile(src) : src;

  return (
    <Img
      src={resolvedSrc}
      alt={alt}
      style={{
        width: '100%',
        height: '100%',
        objectFit: fit,
        display: 'block',
        ...style,
      }}
    />
  );
};
