import {createRoot} from 'react-dom/client';
import { PrototypeSuiteRouter } from './prototypes/wandering-suite/PrototypeSuiteRouter.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<PrototypeSuiteRouter />);
