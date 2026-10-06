import React from 'react';

export type AdBannerFormat = '728x90' | '320x50' | '160x600' | '300x250' | '468x60';

interface AdConfig {
  key: string;
  width: number;
  height: number;
  name: string;
}

const AD_CONFIGS: Record<AdBannerFormat, AdConfig> = {
  '728x90': {
    key: '15717d82754425c736004abecfb0d1c7',
    width: 728,
    height: 90,
    name: 'Leaderboard',
  },
  '320x50': {
    key: '539ab2f58215d079f70842119cc0ae14',
    width: 320,
    height: 50,
    name: 'Mobile Banner',
  },
  '160x600': {
    key: '49b3f83f024251adc3ff86a5f35dc727',
    width: 160,
    height: 600,
    name: 'Wide Skyscraper',
  },
  '300x250': {
    key: '347d16810bfa606fe55afb4e963fe43a',
    width: 300,
    height: 250,
    name: 'Medium Rectangle',
  },
  '468x60': {
    key: '31942f7a3f2d67ce046f050ef778acd5',
    width: 468,
    height: 60,
    name: 'Half Banner',
  },
};

interface AdBannerProps {
  format: AdBannerFormat;
  className?: string;
  showLabel?: boolean;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  format,
  className = '',
  showLabel = false,
}) => {
  const config = AD_CONFIGS[format];
  if (!config) return null;

  const srcDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      background: transparent;
      overflow: hidden;
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      height: 100%;
    }
  </style>
</head>
<body>
  <script type="text/javascript">
    atOptions = {
      'key' : '${config.key}',
      'format' : 'iframe',
      'height' : ${config.height},
      'width' : ${config.width},
      'params' : {}
    };
  </script>
  <script type="text/javascript" src="https://www.highrevenueformat.com/${config.key}/invoke.js"></script>
</body>
</html>`;

  return (
    <div
      className={`flex flex-col items-center justify-center my-2 max-w-full overflow-hidden select-none ${className}`}
      aria-label={`Advertisement ${config.name}`}
    >
      {showLabel && (
        <span className="text-[9px] sm:text-[10px] tracking-widest uppercase font-mono text-stone-600 mb-1 select-none">
          Advertisement
        </span>
      )}
      <div
        style={{
          width: `${config.width}px`,
          height: `${config.height}px`,
          maxWidth: '100%',
        }}
        className="relative bg-stone-900/30 border border-stone-800/60 overflow-hidden flex items-center justify-center shrink-0"
      >
        <iframe
          title={`Ad ${config.name} ${config.width}x${config.height}`}
          srcDoc={srcDoc}
          width={config.width}
          height={config.height}
          scrolling="no"
          loading="lazy"
          className="border-0 overflow-hidden block"
          style={{
            width: `${config.width}px`,
            height: `${config.height}px`,
            border: 0,
            overflow: 'hidden',
          }}
        />
      </div>
    </div>
  );
};
