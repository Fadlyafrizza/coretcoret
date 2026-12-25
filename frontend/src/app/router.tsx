import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from './root-layout'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        index: true,
        lazy: async () => {
          const { HomePage } = await import('../features/home/pages/home-page')
          return { Component: HomePage }
        },
      },
      {
        path: 'rooms/:code',
        lazy: async () => {
          const { RoomPage } = await import('../features/rooms/pages/room-page')
          return { Component: RoomPage }
        },
      },
      {
        path: 'rooms/:code/game',
        lazy: async () => {
          const { GamePage } = await import('../features/game/pages/game-page')
          return { Component: GamePage }
        },
      },
      {
        path: 'rooms/:code/results',
        lazy: async () => {
          const { ResultsPage } = await import('../features/results/pages/results-page')
          return { Component: ResultsPage }
        },
      },
      {
        path: 'account',
        lazy: async () => {
          const { AccountPage } = await import('../features/account/account-page')
          return { Component: AccountPage }
        },
      },
      {
        path: 'reset-password',
        lazy: async () => {
          const { AccountPage } = await import('../features/account/account-page')
          return { Component: AccountPage }
        },
      },
      {
        path: 'create',
        lazy: async () => {
          const { CreatePage } = await import('../features/create/pages/create-page')
          return { Component: CreatePage }
        },
      },
      {
        path: '*',
        lazy: async () => {
          const { NotFoundPage } = await import('../features/home/pages/not-found-page')
          return { Component: NotFoundPage }
        },
      },
    ],
  },
])
