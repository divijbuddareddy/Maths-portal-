import React from 'react';

interface ProgressBarProps {
  percent: number;
  size?: 'sm' | 'md';
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ percent, size = 'md', label }) => {
  const tone = percent >= 100 ? 'done' : percent > 0 ? 'partial' : 'empty';
  return (
    <div
      className={`progress-track progress-${size}`}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`progress-fill progress-${tone}`} style={{ width: `${percent}%` }} />
    </div>
  );
};

export const ProgressRing: React.FC<{ percent: number }> = ({ percent }) => (
  <div
    className="progress-ring"
    style={{ background: `conic-gradient(var(--emerald) ${percent * 3.6}deg, var(--border) 0deg)` }}
  >
    <div className="progress-ring-inner">
      <span className="progress-ring-value">{percent}%</span>
      <span className="progress-ring-label">done</span>
    </div>
  </div>
);
