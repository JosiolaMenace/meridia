import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({base:'./',plugins:[react()],server:{host:'localhost'},build:{chunkSizeWarningLimit:2500,target:'chrome130'}});
