"use client";

import dynamic from 'next/dynamic';
import React from 'react';

const Dither = dynamic(() => import('@/components/Dither'), { ssr: false });

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[calc(100dvh-57px)] overflow-hidden bg-muted/40 dark:bg-background">
      <div className="pointer-events-none absolute inset-0">
        <Dither
          waveColor={[0.5, 0.5, 0.5]}
          disableAnimation={false}
          enableMouseInteraction={false}
          mouseRadius={0.3}
          colorNum={4}
          waveAmplitude={0.3}
          waveFrequency={3}
          waveSpeed={0.05}
        />
      </div>
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-57px)] w-full max-w-md items-center px-4 py-10">
        {children}
      </div>
    </div>
  );
}