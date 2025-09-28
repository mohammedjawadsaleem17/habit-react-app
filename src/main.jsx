import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "./index.css";
import HabitTracker from './HabitTracker.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HabitTracker/>
    {/* <TestTailwind/> */}
  </StrictMode>,
)

function TestTailwind() {
  return (
    <div className="bg-red-500 text-white p-4 rounded-lg m-4">
      🎨 If this box is RED with white text, Tailwind is working!
    </div>
  );
}