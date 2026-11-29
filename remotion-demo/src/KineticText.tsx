import React from 'react';
import { useCurrentFrame } from 'remotion';
import { EaseName, staggerDelay, tween } from './motion';

export type KineticEnter = 'rise' | 'clip' | 'pop' | 'flip3d' | 'slam';

export const KineticText: React.FC<{
  text: string;
  split?: 'words' | 'chars' | 'lines';
  from?: 'start' | 'center' | 'edges';
  enter?: KineticEnter;
  startFrame?: number;
  perItem?: number;
  duration?: number;
  y?: number;
  ease?: EaseName;
  accentWords?: string[];
  accentColor?: string;
  style?: React.CSSProperties;
}> = ({
  text,
  split = 'words',
  from = 'start',
  enter = 'rise',
  startFrame = 0,
  perItem = 2,
  duration = 14,
  y = 34,
  ease = 'power3Out',
  accentWords = [],
  accentColor = '#38BDF8',
  style,
}) => {
  const frame = useCurrentFrame();

  const units =
    split === 'lines'
      ? text.split('\n')
      : split === 'chars'
      ? text.split('')
      : text.split(' ');

  const normalizedAccents = new Set(accentWords.map((w) => w.toLowerCase()));

  return (
    <div
      aria-label={text}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: (style?.textAlign === 'center' ? 'center' : 'flex-start') as React.CSSProperties['justifyContent'],
        gap: split === 'chars' ? 0 : split === 'lines' ? 8 : '0.26em',
        ...style,
      }}
    >
      {units.map((unit, idx) => {
        const delay = startFrame + staggerDelay(idx, units.length, { each: perItem, from });
        const p = tween(frame, { start: delay, duration, ease });
        const cleanWord = unit.toLowerCase().replace(/[^a-z0-9.%+-]/g, '');
        const isAccent = normalizedAccents.has(cleanWord);

        let transform = '';
        let opacity = p;

        if (enter === 'clip') {
          transform = `translateY(${(1 - p) * 112}%)`;
          opacity = 1;
        } else if (enter === 'pop') {
          const s = 0.45 + 0.55 * p;
          transform = `scale(${s}) translateY(${(1 - p) * 14}px)`;
        } else if (enter === 'flip3d') {
          const rx = (1 - p) * 75;
          transform = `perspective(700px) rotateX(${rx}deg) translateY(${(1 - p) * 18}px)`;
        } else if (enter === 'slam') {
          const s = 2.1 - 1.1 * p;
          transform = `scale(${s})`;
        } else {
          transform = `translateY(${(1 - p) * y}px)`;
        }

        const inner = (
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              transform,
              opacity,
              color: isAccent ? accentColor : undefined,
              whiteSpace: unit === ' ' ? 'pre' : undefined,
              willChange: 'transform, opacity',
            }}
          >
            {unit}
          </span>
        );

        if (enter === 'clip') {
          return (
            <span
              key={`${unit}-${idx}`}
              style={{
                display: 'inline-block',
                overflow: 'hidden',
                paddingBottom: '0.08em',
                marginBottom: '-0.08em',
                width: split === 'lines' ? '100%' : undefined,
              }}
            >
              {inner}
            </span>
          );
        }

        return (
          <React.Fragment key={`${unit}-${idx}`}>
            {inner}
          </React.Fragment>
        );
      })}
    </div>
  );
};
