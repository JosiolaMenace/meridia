import {createRoot} from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import './styles.css';
import {App} from './App';
createRoot(document.getElementById('root')!).render(<App/>);
