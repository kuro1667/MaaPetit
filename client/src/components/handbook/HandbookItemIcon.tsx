import { useRef, useState, type ReactNode } from 'react';
import { ImageOff } from 'lucide-react';
import clsx from 'clsx';
import { aggregatorIconFallback, type AggregatorItemIcon } from '@/components/aggregator/aggregatorIcons';
import { resolveHandbookIcon } from '@/utils/handbookIcons';
import { resolveHandbookFallbackIcon } from '@/utils/handbookIconFallback';

interface HandbookItemIconProps {
  name: string;
  size?: number;
  rounded?: boolean;
  className?: string;
  fallbackIcon?: ReactNode;
}

function IconImage({ icon, cdnFallback, placeholder, size }: {
  icon: AggregatorItemIcon | null;
  cdnFallback: string | null;
  placeholder: ReactNode;
  size: number;
}) {
  const [source, setSource] = useState<string | null>(icon ? icon.url : cdnFallback);
  const stage = useRef<'primary' | 'tauri' | 'cdn' | 'done'>(icon ? 'primary' : 'cdn');

  if (!source) return placeholder;
  return (
    <img src={source} alt="" width={size} height={size} loading="lazy" decoding="async"
      referrerPolicy="no-referrer" className="h-full w-full object-contain"
      onError={() => {
        if (stage.current === 'primary' && icon) {
          stage.current = 'tauri';
          void aggregatorIconFallback(icon).then(
            (next) => setSource(next),
            () => {
              if (cdnFallback) {
                stage.current = 'cdn';
                setSource(cdnFallback);
              } else {
                stage.current = 'done';
                setSource(null);
              }
            },
          );
          return;
        }
        if (stage.current === 'tauri' && cdnFallback) {
          stage.current = 'cdn';
          setSource(cdnFallback);
          return;
        }
        stage.current = 'done';
        setSource(null);
      }}
    />
  );
}

export function HandbookItemIcon({ name, size = 48, rounded = false, className, fallbackIcon }: HandbookItemIconProps) {
  const icon = resolveHandbookIcon(name);
  const cdnFallback = resolveHandbookFallbackIcon(name);
  const placeholder = fallbackIcon ?? (
    <ImageOff className="h-2/5 w-2/5 opacity-70" strokeWidth={1.75} />
  );
  const key = icon?.url ?? cdnFallback;
  return (
    <span aria-hidden="true" style={{ width: size, height: size }} className={clsx(
      'inline-flex shrink-0 items-center justify-center overflow-hidden bg-bg-tertiary p-0.5 font-semibold text-text-secondary',
      rounded ? 'rounded-full' : 'rounded-lg',
      className,
    )}>
      {key ? <IconImage key={key} icon={icon} cdnFallback={cdnFallback} size={size} placeholder={placeholder} /> : placeholder}
    </span>
  );
}
