import React from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { StoreProvider } from './services/store'
import { Toaster } from 'sonner'

export function App() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </StoreProvider>
  )
}

export default App
