import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
export default defineConfig({ integrations: [react()], site: 'https://stdlaunder.github.io', base: process.env.GITHUB_ACTIONS ? '/Cpp_trainer' : '/' });
