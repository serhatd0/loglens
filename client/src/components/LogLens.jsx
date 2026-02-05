import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Terminal, Search, Trash2, Pause, Play, Activity, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

// Connect to the server. If in dev mode, it might be heavily proxied, so we might need strict URL.
// For dev, we assume default localhost:3000 if strict port not set.
const socket = io(import.meta.env.DEV ? 'http://localhost:3000' : '/');

const getLogType = (line) => {
    const lowerLine = line.toLowerCase();
    if (lowerLine.includes('error') || lowerLine.includes('fail')) return 'ERROR';
    if (lowerLine.includes('warn')) return 'WARN';
    if (lowerLine.includes('info')) return 'INFO';
    if (lowerLine.includes('success')) return 'SUCCESS';
    return 'DEFAULT';
};

const LogItem = ({ line, index }) => {
    const type = getLogType(line);
    let colorClass = 'text-gray-300 border-l-2 border-transparent';

    if (type === 'ERROR') {
        colorClass = 'text-red-400 bg-red-950/10 border-l-2 border-red-500';
    } else if (type === 'WARN') {
        colorClass = 'text-yellow-400 bg-yellow-950/10 border-l-2 border-yellow-500';
    } else if (type === 'INFO') {
        colorClass = 'text-blue-400 border-l-2 border-blue-500';
    } else if (type === 'SUCCESS') {
        colorClass = 'text-green-400 border-l-2 border-green-500';
    }

    return (
        <div className={cn(
            "font-mono text-xs md:text-sm py-0.5 px-2 hover:bg-white/5 transition-colors break-words animate-in fade-in slide-in-from-left-2 duration-300",
            colorClass
        )}>
            <span className="opacity-50 mr-2 select-none w-8 inline-block text-right text-[10px]">{index + 1}</span>
            {line}
        </div>
    );
};

export default function LogLens() {
    const [logs, setLogs] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('ALL'); // ALL, ERROR, WARN, INFO
    const [stats, setStats] = useState({ error: 0, warn: 0, info: 0 });
    const logsEndRef = useRef(null);

    useEffect(() => {
        socket.on('connect', () => {
            setIsConnected(true);
        });

        socket.on('disconnect', () => {
            setIsConnected(false);
        });

        socket.on('init-logs', (initialLogs) => {
            setLogs(initialLogs);
        });

        const handleLogUpdate = (newLines) => {
            setLogs(prev => {
                // If getting tons of logs, React might struggle with smooth animation if we render all.
                // We limit buffer to 2000 lines for performance.
                const updated = [...prev, ...newLines].slice(-2000);
                return updated;
            });
        };

        socket.on('log-update', handleLogUpdate);

        socket.on('log-reset', () => {
            setLogs([]);
            setStats({ error: 0, warn: 0, info: 0 });
        });

        return () => {
            socket.off('connect');
            socket.off('disconnect');
            socket.off('init-logs');
            socket.off('log-update', handleLogUpdate);
            socket.off('log-reset');
        };
    }, []);

    // Update stats separately
    useEffect(() => {
        const newStats = logs.reduce((acc, line) => {
            const type = getLogType(line);
            if (type === 'ERROR') acc.error++;
            else if (type === 'WARN') acc.warn++;
            else if (type === 'INFO') acc.info++;
            return acc;
        }, { error: 0, warn: 0, info: 0 });
        setStats(newStats);
    }, [logs]);

    // Auto scroll
    useEffect(() => {
        if (!isPaused && logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [logs, isPaused, activeFilter, searchTerm]);

    const toggleFilter = (filterType) => {
        setActiveFilter(prev => prev === filterType ? 'ALL' : filterType);
    };

    const clearLogs = () => {
        setLogs([]);
        setStats({ error: 0, warn: 0, info: 0 });
    };

    const filteredLogs = logs.filter(log => {
        const matchesSearch = log.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = activeFilter === 'ALL' || getLogType(log) === activeFilter;
        return matchesSearch && matchesType;
    });

    return (
        <div className="flex flex-col h-screen overflow-hidden bg-background">
            {/* Header */}
            <header className="flex-none border-b border-border bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4 shadow-sm z-10">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                    <div className="flex items-center gap-3">
                        <div className={cn("p-2 rounded-lg transition-colors", isConnected ? "bg-primary" : "bg-destructive")}>
                            <Terminal className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
                                LogLens
                                {isPaused && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-500 border border-yellow-500/50">PAUSED</span>}
                            </h1>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span className={cn("flex items-center gap-1.5 transition-colors", isConnected ? "text-green-500" : "text-red-500")}>
                                    <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-red-500")} />
                                    {isConnected ? "Live Stream" : "Disconnected"}
                                </span>
                                <span className="text-border">|</span>
                                <span>{logs.length} events</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
                        <Badge
                            variant={activeFilter === 'ERROR' ? "destructive" : "outline"}
                            className={cn("gap-1 cursor-pointer select-none transition-all hover:bg-destructive/10", activeFilter === 'ERROR' && "hover:bg-destructive")}
                            onClick={() => toggleFilter('ERROR')}
                        >
                            <AlertCircle className="w-3 h-3" /> {stats.error} Errors
                        </Badge>
                        <Badge
                            variant={activeFilter === 'WARN' ? "default" : "outline"}
                            className={cn("gap-1 cursor-pointer select-none transition-all border-yellow-500 text-yellow-500 hover:bg-yellow-500/10", activeFilter === 'WARN' && "bg-yellow-500 text-black hover:bg-yellow-600 hover:text-black")}
                            onClick={() => toggleFilter('WARN')}
                        >
                            <AlertTriangle className="w-3 h-3" /> {stats.warn} Warnings
                        </Badge>
                        <Badge
                            variant={activeFilter === 'INFO' ? "secondary" : "outline"}
                            className={cn("gap-1 cursor-pointer select-none transition-all border-blue-500 text-blue-500 hover:bg-blue-500/10", activeFilter === 'INFO' && "bg-blue-500 text-white hover:bg-blue-600")}
                            onClick={() => toggleFilter('INFO')}
                        >
                            <Info className="w-3 h-3" /> {stats.info} Info
                        </Badge>
                    </div>

                    <div className="flex items-center gap-2 flex-1 md:flex-none min-w-[300px]">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search logs..."
                                className="pl-9 h-9 bg-background/50"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-1 border-l border-border pl-2 ml-1">
                            <Button
                                variant={isPaused ? "default" : "outline"}
                                size="icon"
                                className="h-9 w-9"
                                onClick={() => setIsPaused(!isPaused)}
                                title={isPaused ? "Resume Auto-scroll" : "Pause Auto-scroll"}
                            >
                                {isPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4 fill-current" />}
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-9 w-9 hover:bg-destructive/20 hover:text-destructive hover:border-destructive/50"
                                onClick={clearLogs}
                                title="Clear Logs"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Log Area */}
            <main className="flex-1 overflow-hidden relative bg-black/40">
                <ScrollArea className="h-full w-full">
                    <div className="p-4 min-h-full">
                        {filteredLogs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-[50vh] text-muted-foreground animate-in zoom-in-95 duration-500">
                                <div className="p-4 rounded-full bg-accent/5 mb-4">
                                    <Activity className="w-12 h-12 opacity-50" />
                                </div>
                                <p className="text-lg font-medium">No logs found</p>
                                <p className="text-sm opacity-60">
                                    {searchTerm || activeFilter !== 'ALL' ? "Try adjusting your filters" : "Waiting for incoming data..."}
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-[1px]">
                                {filteredLogs.map((log, i) => (
                                    <LogItem key={`${i}-${log.substring(0, 10)}`} line={log} index={i} />
                                ))}
                            </div>
                        )}
                        <div ref={logsEndRef} className="h-4" />
                    </div>
                </ScrollArea>

                {/* Floating Action Button for Scroll to Bottom if paused and scrolled up */}
                {isPaused && (
                    <div className="absolute bottom-8 right-8 animate-in fade-in slide-in-from-bottom-4">
                        <Button onClick={() => { setIsPaused(false); logsEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }} className="shadow-lg gap-2">
                            <Play className="w-3 h-3" /> Resume & Scroll
                        </Button>
                    </div>
                )}
            </main>
        </div>
    );
}
