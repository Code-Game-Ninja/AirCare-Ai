import React from 'react';
import { Composition } from 'remotion';
import { AirCareDemo, AirCareDemoSchema } from './AirCareDemo';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AirCareProjectDemo"
      component={AirCareDemo}
      durationInFrames={1800}
      fps={30}
      width={1920}
      height={1080}
      schema={AirCareDemoSchema}
      defaultProps={{
        projectName: 'AirCare AI',
        siteUrl: 'aircare-ai-eight.vercel.app',
        githubUrl: 'github.com/Code-Game-Ninja/AirCare-Ai',
        observedAqi: 303,
        observedPm25: 123.9,
        connectorsCount: 7,
        rolesCount: 5,
        routesCount: 26,
      }}
    />
  );
};
