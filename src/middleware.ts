import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/pricing',
  '/pricing/',
  '/privacy',
  '/projects',
  '/projects/',
  '/privacy/',
  '/contact',
  '/contact/',
  '/api/checkout(.*)',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks(.*)',
  '/api/public(.*)',
]);

export default clerkMiddleware(async (auth, request) => {
  // Uncomment the next lines to skip auth in local development if needed:
  // if (process.env.NODE_ENV === "development") {
  //   return;
  // }

  if (!isPublicRoute(request)) {
    await auth.protect();
  }
}, {
  // Send people to the sign-in page on this site, not Clerk's hosted page.
  signInUrl: '/sign-in',
  signUpUrl: '/sign-up',
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
