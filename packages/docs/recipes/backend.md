# Talk to a backend

A backend decides which websites may call it. Your app has two origins, and the backend has to allow both:

| Mode | Origin |
| --- | --- |
| `vitron dev` | `http://localhost:9000`, or the port you configured |
| Packaged app | `http://vitron.localhost` |

## Allow the origins

This Node.js server answers both and nobody else:

```js
// backend.mjs
import http from 'node:http';

const origins = ['http://localhost:9000', 'http://vitron.localhost'];

http.createServer((request, response) => {
    const { origin } = request.headers;

    if (origins.includes(origin)) {
        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Vary', 'Origin');
    }

    response.end('Hello from the backend');
}).listen(4000);
```

Most web frameworks have a CORS setting that takes the same list. If you send cookies or custom headers, configure those there too.

## Call it from the page

```ts
// src/renderer/main.ts
fetch('http://127.0.0.1:4000/')
    .then((response) => response.text())
    .then(console.log)
    .catch(console.error);
```

## Check it

Start the backend, then run the app with `npm run dev` and look in the window's developer tools. Package the app and check again: a forgotten origin only shows up there.

::: warning
The origin does not prove that a request comes from your app. Any program can send that header, so protect private data with a login.
:::
