import { Outlet, ScrollRestoration } from 'react-router-dom'

/**
 * Wraps every route. The window is the scroll container, and without this a new page opened
 * from the nav kept the previous page's scroll position. ScrollRestoration starts each new
 * navigation at the top and puts Back/Forward where the user left that page.
 */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}
