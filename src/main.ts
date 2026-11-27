import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import './styles/base.css';
import './styles/themes.css';
import './styles/ui.css';

createApp(App).use(router).mount('#app');
