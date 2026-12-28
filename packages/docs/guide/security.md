# Security and origins

## Keep the bridge narrow

Every function you provide can be called by any script in your page. Provide what your UI needs, and check arguments in the main process as you would in a web server.

## Keep secrets out of the renderer

The packaged app serves its files from a local port. It listens on `127.0.0.1` only and serves nothing but the renderer. Other programs on the same computer can read those files, though, as anyone who has your app can. Passwords and private keys do not belong there.

## Your page's origin

Packaged pages have the origin `http://vitron.localhost`. During development it is `http://localhost` with your port. A backend that restricts origins has to allow both. See [Talk to a backend](/recipes/backend).

## Mac App Store

Apps in the Mac App Store need permission to listen on a local port. Add the `com.apple.security.network.server` entitlement.
