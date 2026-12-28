import { inject } from 'vitron/renderer';

const title = document.querySelector('h1');

if (title) {
    title.textContent = 'Welcome to Vitron';
}

// Provided by src/preload/index.ts
console.log(inject<string>('foo'));
