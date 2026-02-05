import { useEffect } from 'react'
import LogLens from './components/LogLens'

function App() {
    useEffect(() => {
        // Force dark mode
        document.documentElement.classList.add('dark');
    }, []);

    return (
        <div className="min-h-screen bg-background text-foreground font-sans antialiased">
            <LogLens />
        </div>
    )
}

export default App
