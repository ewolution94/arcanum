import './app.css';
// Folio's shared elements (vendor/ewo, from `npm run vendor -- arcanum` in Folio); each defines itself once.
import '../vendor/ewo/elements/button.js';
import '../vendor/ewo/elements/field.js';
import '../vendor/ewo/elements/segmented.js';
import '../vendor/ewo/elements/switch.js';
import '../vendor/ewo/elements/badge.js';
import '../vendor/ewo/elements/empty.js';
import '../vendor/ewo/elements/toaster.js';
import { pressFeedback } from '../vendor/ewo/elements/press.js';

import { mount } from 'svelte';
import App from './App.svelte';

pressFeedback();
mount(App, { target: document.getElementById('app')! });
