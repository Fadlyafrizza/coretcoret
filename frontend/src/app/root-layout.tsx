import { Outlet, ScrollRestoration } from 'react-router-dom'
import { MediaRoomProvider } from '../features/calls/components/MediaRoomProvider'

export function RootLayout() {
  return (
    <>
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 h-0 w-0 overflow-hidden"
        focusable="false"
      >
        <defs>
          <filter
            id="pencil-long"
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035"
              numOctaves="2"
              seed="7"
              result="pencil-noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="pencil-noise"
              scale="1.8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <filter id="pencil" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="wobble"/>
            <feDisplacementMap in="SourceGraphic" in2="wobble" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
            <feColorMatrix in="drawn" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.1 -1.1 -1.1 0 2.9" result="dark"/>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" result="noise"/>
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.1 0 0 0 -0.3" result="grain"/>
            <feComposite in="dark" in2="grain" operator="arithmetic" k1="1" k2="-1" k3="0" k4="1" result="keep"/>
            <feComposite in="drawn" in2="keep" operator="in"/>
          </filter>
        </defs>
      </svg>
      <ScrollRestoration />
      <MediaRoomProvider>
        <Outlet />
      </MediaRoomProvider>
    </>
  )
}
