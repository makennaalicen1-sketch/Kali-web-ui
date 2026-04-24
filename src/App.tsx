import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, ShieldAlert, Globe, Wifi, Search, 
  Terminal as TerminalIcon, Play, SquareTerminal, 
  Cpu, HardDrive, Shield, AlertTriangle, LayoutGrid,
  CreditCard, BarChart3, History, Zap, Package, Download, CheckCircle2, Loader2,
  Smartphone, Network, MonitorDot, Server, RefreshCcw
} from 'lucide-react';

type Tool = {
  id: string;
  name: string;
  description: string;
  command: string;
  dependencies?: string[];
};

type UsageRecord = {
  id: string;
  toolName: string;
  timestamp: string;
  cost: number;
};

type Category = {
  id: string;
  name: string;
  icon: React.ElementType;
  tools: Tool[];
};

const REPOSITORY_TOOLS: Tool[] = [
  { id: 'metasploit', name: 'Metasploit', description: 'Exploitation framework for security testing', command: 'msfconsole', dependencies: ['postgresql', 'ruby'] },
  { id: 'hydra', name: 'Hydra', description: 'Parallelized login cracker', command: 'hydra -l user -P pass.txt ssh://target', dependencies: ['libssh', 'libssl'] },
  { id: 'john', name: 'John the Ripper', description: 'Fast password cracker', command: 'john --wordlist=pass.txt hash.txt', dependencies: ['libssl-dev'] },
  { id: 'gobuster', name: 'GoBuster', description: 'Tool used to brute-force URIs and DNS subdomains', command: 'gobuster dir -u http://target.com -w wordlist.txt', dependencies: ['golang'] },
  { id: 'bettercap', name: 'Bettercap', description: 'Swiss army knife for network attacks and monitoring', command: 'bettercap -iface eth0', dependencies: ['libpcap', 'libusb'] },
];

const BASE_CATEGORIES: Category[] = [
  {
    id: 'network',
    name: 'Network Analysis',
    icon: Activity,
    tools: [
      { id: 'nmap', name: 'Nmap', description: 'Network exploration tool and security / port scanner', command: 'nmap -sS -O target_ip' },
      { id: 'wireshark', name: 'Wireshark', description: 'Network protocol analyzer', command: 'wireshark &' },
      { id: 'tcpdump', name: 'Tcpdump', description: 'Command-line packet analyzer', command: 'tcpdump -i eth0' },
      { id: 'netdiscover', name: 'Netdiscover', description: 'Active/passive ARP reconnaissance tool', command: 'netdiscover -r 192.168.1.0/24' },
    ]
  },
  {
    id: 'vuln',
    name: 'Vulnerability Assessment',
    icon: ShieldAlert,
    tools: [
      { id: 'openvas', name: 'OpenVAS', description: 'Full-featured vulnerability scanner', command: 'openvas-start' },
      { id: 'nikto', name: 'Nikto', description: 'Web server scanner', command: 'nikto -h http://target.com' },
      { id: 'searchsploit', name: 'SearchSploit', description: 'Command line search tool for Exploit-DB', command: 'searchsploit apache 2.4' },
    ]
  },
  {
    id: 'web',
    name: 'Web App Testing',
    icon: Globe,
    tools: [
      { id: 'burp', name: 'Burp Suite', description: 'Web vulnerability scanner and proxy', command: 'burpsuite' },
      { id: 'sqlmap', name: 'SQLmap', description: 'Automatic SQL injection and database takeover tool', command: 'sqlmap -u "http://target.com/page?id=1" --dbs' },
      { id: 'dirb', name: 'DIRB', description: 'Web content scanner', command: 'dirb http://target.com' },
      { id: 'wpscan', name: 'WPScan', description: 'WordPress vulnerability scanner', command: 'wpscan --url http://target.com' },
    ]
  },
  {
    id: 'wireless',
    name: 'Wireless Attacks',
    icon: Wifi,
    tools: [
      { id: 'aircrack', name: 'Aircrack-ng', description: '802.11 WEP and WPA-PSK keys cracking program', command: 'aircrack-ng capture.cap' },
      { id: 'reaver', name: 'Reaver', description: 'Brute force attack against Wifi Protected Setup', command: 'reaver -i wlan0mon -b 00:11:22:33:44:55' },
      { id: 'wifite', name: 'Wifite', description: 'Automated wireless attack tool', command: 'wifite --kill' },
    ]
  },
  {
    id: 'forensics',
    name: 'Forensics',
    icon: Search,
    tools: [
      { id: 'autopsy', name: 'Autopsy', description: 'Digital forensics platform', command: 'autopsy' },
      { id: 'binwalk', name: 'Binwalk', description: 'Firmware analysis tool', command: 'binwalk -e firmware.bin' },
      { id: 'volatility', name: 'Volatility', description: 'Advanced memory forensics framework', command: 'volatility -f memdump.raw imageinfo' },
    ]
  }
];

const CATEGORIES: Category[] = [
  {
    id: 'all',
    name: 'All Tools',
    icon: LayoutGrid,
    tools: BASE_CATEGORIES.flatMap(c => c.tools)
  },
  ...BASE_CATEGORIES,
  {
    id: 'system',
    name: 'Network Discovery',
    icon: Network,
    tools: [] // Special view
  },
  {
    id: 'billing',
    name: 'Billing & Usage',
    icon: CreditCard,
    tools: [] // Special view
  },
  {
    id: 'installer',
    name: 'Package Manager',
    icon: Package,
    tools: [] // Special view
  }
];

export default function App() {
  const [activeCategory, setActiveCategory] = useState<string>(CATEGORIES[0].id);
  const [terminalInput, setTerminalInput] = useState<string>('');
  const [usageHistory, setUsageHistory] = useState<UsageRecord[]>([]);
  const [installedToolIds, setInstalledToolIds] = useState<string[]>(BASE_CATEGORIES.flatMap(c => c.tools.map(t => t.id)));
  const [installedDependencies, setInstalledDependencies] = useState<string[]>([]);
  const [selectedInstallerToolId, setSelectedInstallerToolId] = useState<string | null>(null);
  const [installingToolId, setInstallingToolId] = useState<string | null>(null);
  const [installProgress, setInstallProgress] = useState<number>(0);
  const [terminalOutput, setTerminalOutput] = useState<string[]>([
    'NetHunter Web UI Live Core initialized.',
    'System status: ONLINE | Node: 0.0.0.0',
    'Type "help" or select a tool to execute.'
  ]);
  const [networkData, setNetworkData] = useState<{ interfaces: any[], devices: any[] } | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [wifiNetworks, setWifiNetworks] = useState<any[]>([]);
  const [isScanningWifi, setIsScanningWifi] = useState(false);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const terminalInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const focusTerminal = () => {
    terminalInputRef.current?.focus();
  };

  useEffect(() => {
    scrollToBottom();
  }, [terminalOutput]);

  const recordUsage = (toolName: string) => {
    const newRecord: UsageRecord = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      toolName: toolName,
      timestamp: new Date().toLocaleTimeString(),
      cost: 0.05
    };
    setUsageHistory(prev => [newRecord, ...prev]);
  };

  const fetchNetworkData = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/network/discover');
      const data = await res.json();
      setNetworkData(data);
    } catch (error) {
      console.error("Discovery failed", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const scanWifi = async () => {
    setIsScanningWifi(true);
    setTerminalOutput(prev => [...prev, '[*] Initializing Wi-Fi scan on wlan0mon...']);
    try {
      const res = await fetch('/api/wireless/scan');
      const data = await res.json();
      setWifiNetworks(data.networks);
      setTerminalOutput(prev => [...prev, `[+] Scan complete. Found ${data.networks.length} access points.`]);
    } catch (error) {
      setTerminalOutput(prev => [...prev, '[!] Wi-Fi scan failed. Check interface.']);
    } finally {
      setIsScanningWifi(false);
    }
  };

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const downloadInstaller = () => {
    const script = `#!/bin/bash
# NetHunter Web UI Live Core Installer
echo "------------------------------------------------"
echo "  NetHunter Web UI Live Core - Installer v1.0"
echo "------------------------------------------------"

if [[ $EUID -ne 0 ]]; then
   echo "This script must be run as root" 
   exit 1
fi

echo "[*] Checking system architecture..."
ARCH=$(uname -m)
echo "[+] Detected: $ARCH"

echo "[*] Updating package repositories..."
apt-get update -y > /dev/null

echo "[*] Installing core dependencies (nodejs, git, build-essential)..."
apt-get install -y nodejs npm git build-essential > /dev/null

echo "[*] Fetching Live Core source..."
git clone https://github.com/nethunter/web-ui-live ./nethunter-core > /dev/null 2>&1

cd nethunter-core
echo "[*] Running npm install..."
npm install > /dev/null

echo "[*] Configuring systemd services..."
cat <<EOF > /etc/systemd/system/nethunter.service
[Unit]
Description=NetHunter Web UI
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/npm run dev
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

systemctl enable nethunter
systemctl start nethunter

echo "------------------------------------------------"
echo "[+] DEPLOYMENT SUCCESSFUL"
echo "[+] NetHunter is now listening on http://0.0.0.0:3000"
echo "------------------------------------------------"
`;
    const blob = new Blob([script], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nethunter-install.sh';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalInput.trim();
    if (!cmd) return;

    setTerminalOutput(prev => [...prev, `root@nethunter:~# ${cmd}`]);
    setTerminalInput('');

    try {
      const res = await fetch('/api/terminal/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd })
      });
      const data = await res.json();
      
      if (data.output) {
        setTerminalOutput(prev => [...prev, ...data.output.filter((l: string) => !l.startsWith('root@'))]);
      }

      if (data.sessionId) {
        const sessionId = data.sessionId;
        const interval = setInterval(async () => {
          try {
            const sessionRes = await fetch(`/api/sessions/${sessionId}/stream`);
            if (!sessionRes.ok) throw new Error('Session lost');
            const sessionData = await sessionRes.json();
            
            if (sessionData.logs && sessionData.logs.length > 0) {
              setTerminalOutput(prev => [...prev, ...sessionData.logs]);
            }
            
            if (sessionData.status === 'finished' || sessionData.status === 'failed') {
              clearInterval(interval);
            }
          } catch (err) {
            clearInterval(interval);
            setTerminalOutput(prev => [...prev, `[!] Pipeline break for session ${sessionId}`]);
          }
        }, 1200);
      }
      
      recordUsage(cmd.split(' ')[0]);
    } catch (error) {
      setTerminalOutput(prev => [...prev, `[!] Communication error with backend.`]);
    }
  };

  const installTool = (tool: Tool) => {
    if (installedToolIds.includes(tool.id) || installingToolId) return;

    setInstallingToolId(tool.id);
    setInstallProgress(0);
    
    setTerminalOutput(prev => [
      ...prev,
      `root@nethunter:~# apt install ${tool.id}`,
      `[*] Reading package lists... Done`,
      `[*] Building dependency tree... Done`,
      `[*] The following NEW packages will be installed:`,
      `  ${[tool.id, ...(tool.dependencies || [])].join(' ')}`,
      `[*] Need to get 14.2 MB of archives.`,
    ]);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      setInstallProgress(progress);
      
      if (progress % 20 === 0) {
        setTerminalOutput(prev => [
          ...prev,
          `[*] Progress: ${progress}% - Unpacking ${tool.id}...`
        ]);
      }

      if (progress >= 100) {
        clearInterval(interval);
        setInstalledToolIds(prev => [...prev, tool.id]);
        if (tool.dependencies) {
          setInstalledDependencies(prev => [...Array.from(new Set([...prev, ...tool.dependencies!]))]);
        }
        setInstallingToolId(null);
        setInstallProgress(0);
        setTerminalOutput(prev => [
          ...prev,
          `[+] Setting up ${tool.id}...`,
          `[+] Installation of ${tool.name} completed successfully.`,
          'root@nethunter:~# '
        ]);
      }
    }, 150);
  };

  const executeTool = async (tool: Tool) => {
    setTerminalOutput(prev => [...prev, `root@nethunter:~# ${tool.command}`]);
    try {
      const res = await fetch('/api/terminal/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: tool.command })
      });
      const data = await res.json();
      
      if (data.output) {
        setTerminalOutput(prev => [...prev, ...data.output.filter((l: string) => !l.startsWith('root@'))]);
      }

      if (data.jobId) {
        const jobId = data.jobId;
        const interval = setInterval(async () => {
          try {
            const jobRes = await fetch(`/api/jobs/${jobId}`);
            if (!jobRes.ok) throw new Error('Job lost');
            const jobData = await jobRes.json();
            
            if (jobData.output && jobData.output.length > 0) {
              setTerminalOutput(prev => [...prev, ...jobData.output]);
            }
            
            if (jobData.status === 'completed' || jobData.status === 'failed') {
              clearInterval(interval);
            }
          } catch (err) {
            clearInterval(interval);
          }
        }, 1500);
      }

      recordUsage(tool.name);
    } catch (error) {
      setTerminalOutput(prev => [...prev, `[!] Failed to execute ${tool.name}`]);
    }
  };

  const activeCategoryData = CATEGORIES.find(c => c.id === activeCategory);
  
  // Filter tools based on installation status
  const getVisibleTools = () => {
    if (activeCategory === 'all') {
      const allTools = [...BASE_CATEGORIES.flatMap(c => c.tools), ...REPOSITORY_TOOLS];
      return allTools.filter(t => installedToolIds.includes(t.id));
    }
    if (activeCategory === 'installer' || activeCategory === 'billing' || activeCategory === 'system') return [];
    
    const category = BASE_CATEGORIES.find(c => c.id === activeCategory);
    if (!category) return [];
    
    return category.tools.filter(t => installedToolIds.includes(t.id));
  };

  const visibleTools = getVisibleTools();

  return (
    <div className="min-h-screen bg-zinc-950 text-emerald-500 font-mono flex flex-col md:flex-row overflow-hidden selection:bg-emerald-500/30">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-emerald-900/50 bg-zinc-950/80 backdrop-blur flex flex-col z-10">
        <div className="p-4 border-b border-emerald-900/50 flex items-center gap-3">
          <Shield className="w-6 h-6 text-emerald-400" />
          <h1 className="text-lg font-bold tracking-wider text-emerald-400">NETHUNTER<br/><span className="text-xs text-emerald-600">WEB SIMULATOR</span></h1>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const isActive = activeCategory === category.id;
              
              return (
                <li key={category.id}>
                  <button
                    onClick={() => setActiveCategory(category.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 text-left ${
                      isActive 
                        ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.1)]' 
                        : 'text-emerald-600 hover:bg-emerald-900/20 hover:text-emerald-400'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : ''}`} />
                    <span className="text-sm tracking-wide">{category.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="p-4 border-t border-emerald-900/50 text-xs text-emerald-700 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-3 h-3" /> <span>CPU: 12%</span>
          </div>
          <div className="flex items-center gap-2">
            <HardDrive className="w-3 h-3" /> <span>MEM: 2.4GB / 8GB</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Background Grid Effect */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#064e3b1a_1px,transparent_1px),linear-gradient(to_bottom,#064e3b1a_1px,transparent_1px)] bg-[size:2rem_2rem] pointer-events-none" />
        
        {/* Top Header */}
        <header className="h-14 border-b border-emerald-900/50 flex items-center px-6 bg-zinc-950/80 backdrop-blur z-10 justify-between">
          <div className="flex items-center gap-2 text-emerald-400">
            {activeCategoryData && <activeCategoryData.icon className="w-5 h-5" />}
            <h2 className="text-lg font-semibold tracking-wide">{activeCategoryData?.name}</h2>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={downloadInstaller}
              className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-md border border-emerald-500/30 transition-all font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              DOWNLOAD APP
            </button>
            <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-950/30 px-3 py-1 rounded-full border border-emerald-900/50">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              SYSTEM LIVE
            </div>
          </div>
        </header>

        {/* Tools Grid, Billing View, or Package Manager */}
        <div className="flex-1 overflow-y-auto p-6 z-10">
          <AnimatePresence mode="wait">
            {activeCategory === 'wireless' ? (
              <motion.div
                key="wireless"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-600">Wireless Environment Discovery</h3>
                  <button 
                    onClick={scanWifi}
                    disabled={isScanningWifi}
                    className="flex items-center gap-2 text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 rounded hover:bg-emerald-500/20 disabled:opacity-50"
                  >
                    <Wifi className={`w-3.5 h-3.5 ${isScanningWifi ? 'animate-pulse' : ''}`} />
                    {isScanningWifi ? 'SCANNING...' : 'SCAN NETWORKS'}
                  </button>
                </div>

                <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-emerald-900/40 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Wifi className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300">Available Access Points</h3>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-emerald-950/20 text-emerald-600 uppercase text-[10px] tracking-widest">
                        <tr>
                          <th className="px-5 py-3 font-medium">SSID</th>
                          <th className="px-5 py-3 font-medium">BSSID</th>
                          <th className="px-5 py-3 font-medium">SECURITY</th>
                          <th className="px-5 py-3 font-medium">SIGNAL</th>
                          <th className="px-5 py-3 font-medium">CHAN</th>
                          <th className="px-5 py-3 font-medium text-right">ACTION</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-900/20">
                        {wifiNetworks.length > 0 ? (
                          wifiNetworks.map((net, i) => (
                            <React.Fragment key={i}>
                              <tr className="hover:bg-emerald-950/10 transition-colors">
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-2">
                                    <span className="text-emerald-300 font-bold">{net.ssid}</span>
                                    {net.pwned && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                                  </div>
                                </td>
                                <td className="px-5 py-3 text-emerald-700 font-mono text-xs">{net.bssid}</td>
                                <td className="px-5 py-3 text-emerald-500">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] border ${net.security === 'Open' ? 'text-red-400 border-red-500/30 bg-red-500/10' : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'}`}>
                                    {net.security}
                                  </span>
                                </td>
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-12 bg-zinc-800 h-1 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full ${net.signal > -50 ? 'bg-emerald-500' : net.signal > -70 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                        style={{ width: `${Math.max(10, 100 + net.signal)}%` }}
                                      ></div>
                                    </div>
                                    <span className="text-[10px] text-emerald-600">{net.signal} dBm</span>
                                  </div>
                                </td>
                                <td className="px-5 py-3 text-emerald-600 font-mono text-xs">{net.channel}</td>
                                <td className="px-5 py-3 text-right">
                                  <div className="flex gap-2 justify-end">
                                    {net.pwned && (
                                      <button 
                                        onClick={() => setTerminalOutput(prev => [...prev, `[ACCESS] Decrypting packets for ${net.ssid}...`, `[PASS] ${net.credentials.password}`])}
                                        className="text-[10px] text-yellow-400 border border-yellow-500/30 bg-yellow-500/10 px-2 py-1 rounded hover:bg-yellow-400 hover:text-black transition-all"
                                      >
                                        Keys
                                      </button>
                                    )}
                                    <button 
                                      onClick={() => executeTool({ id: 'capture', name: 'Handshake Capture', description: '', command: `airodump-ng --bssid ${net.bssid} --channel ${net.channel} wlan0mon` })}
                                      className="text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 rounded hover:bg-emerald-400 hover:text-black transition-all"
                                    >
                                      Intercept
                                    </button>
                                  </div>
                                </td>
                              </tr>
                              {net.pwned && (
                                <tr className="bg-emerald-950/5">
                                  <td colSpan={6} className="px-5 py-2">
                                    <div className="flex gap-4 items-center">
                                      <div className="text-[10px] flex items-center gap-2">
                                        <span className="text-emerald-800 font-bold uppercase">Linked:</span>
                                        {net.credentials.accounts.map((acc: string, idx: number) => (
                                          <span key={idx} className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20">{acc}</span>
                                        ))}
                                      </div>
                                      <div className="h-3 w-px bg-emerald-900/40"></div>
                                      <div className="text-[10px] flex items-center gap-2">
                                        <span className="text-emerald-800 font-bold uppercase">Files:</span>
                                        {net.captured_data.map((file: any, idx: number) => (
                                          <button 
                                            key={idx} 
                                            className="group flex items-center gap-1.5 text-emerald-500 hover:text-emerald-200"
                                            onClick={() => {
                                              const blob = new Blob([`Simulated content for ${file.name}`], { type: 'text/plain' });
                                              const url = URL.createObjectURL(blob);
                                              const a = document.createElement('a'); a.href = url; a.download = file.name; a.click();
                                            }}
                                          >
                                            <Download className="w-2.5 h-2.5" />
                                            {file.name} ({file.size})
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="px-5 py-10 text-center text-emerald-800 italic">
                              {isScanningWifi ? 'Scan in progress...' : 'No networks captured. Run a scan to populate the table.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {visibleTools.map((tool) => (
                    <motion.div
                      key={tool.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-5 group hover:border-emerald-500/50 transition-all duration-300"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-emerald-300 font-bold text-lg tracking-wide group-hover:text-emerald-100 transition-colors">{tool.name}</h3>
                          <p className="text-emerald-700 text-xs mt-1 leading-relaxed">{tool.description}</p>
                        </div>
                        <div className="bg-emerald-950/30 p-2 rounded-lg border border-emerald-900/50 group-hover:bg-emerald-500/10 group-hover:border-emerald-500/30 transition-all">
                          <Play className="w-5 h-5 text-emerald-500" />
                        </div>
                      </div>
                      
                      <div className="bg-black/50 rounded p-3 mb-4 border border-zinc-800 group-hover:border-emerald-900/30 transition-all">
                        <code className="text-emerald-400 text-xs block truncate">$ {tool.command}</code>
                      </div>

                      <button
                        onClick={() => executeTool(tool)}
                        className="w-full py-2 bg-emerald-900/20 hover:bg-emerald-500 text-emerald-500 hover:text-black border border-emerald-500/30 rounded transition-all duration-200 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                      >
                        <SquareTerminal className="w-4 h-4" />
                        Execute Tool
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : activeCategory === 'system' ? (
              <motion.div
                key="system"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-600">Local Network Reconnaissance</h3>
                  <button 
                    onClick={fetchNetworkData}
                    className="flex items-center gap-2 text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 rounded hover:bg-emerald-500/20"
                  >
                    <RefreshCcw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                    RESYNC DEVICES
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {networkData?.interfaces.map((iface, i) => (
                    <div key={i} className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-emerald-600 mb-2">
                        <Server className="w-4 h-4" />
                        <span className="text-[10px] uppercase font-bold">{iface.interface}</span>
                      </div>
                      <div className="text-lg font-bold text-emerald-400">{iface.address}</div>
                      <div className="text-[10px] text-emerald-800 font-mono mt-1">MAC: {iface.mac}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-emerald-900/40 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <MonitorDot className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300">Live Network Infrastructure</h3>
                    </div>
                    <span className="text-[10px] text-emerald-600 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      {networkData?.devices.length || 0} ACTIVE NODES
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 divide-x divide-y divide-emerald-900/20">
                    {networkData?.devices.map((device) => (
                      <div key={device.id} className="p-4 hover:bg-emerald-950/20 transition-all group">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            {device.hostname.includes('iPhone') ? <Smartphone className="w-4 h-4 text-emerald-600" /> : <MonitorDot className="w-4 h-4 text-emerald-400" />}
                            <span className="text-sm font-bold text-emerald-300 group-hover:text-emerald-100">{device.hostname}</span>
                          </div>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-sm ${device.vulnerabilities.length > 0 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'}`}>
                            {device.vulnerabilities.length} CVEs
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-emerald-800">IP:</span>
                            <span className="text-emerald-500">{device.ip}</span>
                          </div>
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-emerald-800">LTNCY:</span>
                            <span className="text-emerald-500">{device.latency}ms</span>
                          </div>
                          {device.vulnerabilities.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {device.vulnerabilities.map((v: any, idx: number) => (
                                <div key={idx} className="text-[9px] text-red-400/80 font-mono truncate">
                                  [{v.id}] {v.desc}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button 
                            onClick={() => executeTool({ id: 'scan', name: 'Quick Scan', description: '', command: `nmap -sV ${device.ip}` })}
                            className="flex-1 text-[10px] py-1 rounded bg-emerald-500/10 hover:bg-emerald-400 hover:text-black border border-emerald-500/30 transition-all font-bold uppercase tracking-tighter"
                          >
                            Live Scan
                          </button>
                          <button 
                            onClick={() => executeTool({ id: 'exploit', name: 'Exploit', description: '', command: `msfconsole -x "use exploit/multi/handler; set RHOSTS ${device.ip}; run"` })}
                            className="flex-1 text-[10px] py-1 rounded bg-emerald-500/10 hover:bg-red-500/80 hover:text-white border border-emerald-500/30 hover:border-red-500/50 transition-all font-bold uppercase tracking-tighter"
                          >
                            Execute
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : activeCategory === 'billing' ? (
              <motion.div
                key="billing"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                {/* Billing Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-5">
                    <div className="flex items-center gap-3 mb-2 text-emerald-600">
                      <Zap className="w-4 h-4" />
                      <span className="text-xs uppercase tracking-widest">Total Requests</span>
                    </div>
                    <div className="text-3xl font-bold text-emerald-400">{usageHistory.length}</div>
                  </div>
                  <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-5">
                    <div className="flex items-center gap-3 mb-2 text-emerald-600">
                      <BarChart3 className="w-4 h-4" />
                      <span className="text-xs uppercase tracking-widest">Est. Monthly Cost</span>
                    </div>
                    <div className="text-3xl font-bold text-emerald-400">
                      ${(usageHistory.reduce((acc, curr) => acc + curr.cost, 0)).toFixed(2)}
                    </div>
                  </div>
                  <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-5">
                    <div className="flex items-center gap-3 mb-2 text-emerald-600">
                      <CreditCard className="w-4 h-4" />
                      <span className="text-xs uppercase tracking-widest">Current Plan</span>
                    </div>
                    <div className="text-xl font-bold text-emerald-400">Pay-As-You-Go</div>
                    <div className="text-[10px] text-emerald-700 mt-1">$0.05 / request</div>
                  </div>
                </div>

                {/* Usage History Table */}
                <div className="bg-zinc-900/50 border border-emerald-900/40 rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-emerald-900/40 flex items-center gap-3">
                    <History className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-300">Request History</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-emerald-950/20 text-emerald-600 uppercase text-[10px] tracking-widest">
                        <tr>
                          <th className="px-5 py-3 font-medium">Request ID</th>
                          <th className="px-5 py-3 font-medium">Tool</th>
                          <th className="px-5 py-3 font-medium">Timestamp</th>
                          <th className="px-5 py-3 font-medium text-right">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-900/20">
                        {usageHistory.length > 0 ? (
                          usageHistory.map((record) => (
                            <tr key={record.id} className="hover:bg-emerald-950/10 transition-colors">
                              <td className="px-5 py-3 text-emerald-700 font-mono text-xs">{record.id}</td>
                              <td className="px-5 py-3 text-emerald-400 font-medium">{record.toolName}</td>
                              <td className="px-5 py-3 text-emerald-600">{record.timestamp}</td>
                              <td className="px-5 py-3 text-emerald-400 text-right font-mono">${record.cost.toFixed(2)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-5 py-10 text-center text-emerald-800 italic">
                              No requests recorded in current session.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            ) : activeCategory === 'installer' ? (
              <motion.div
                key="installer"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="flex flex-col lg:flex-row gap-6 h-full"
              >
                {/* Tools List */}
                <div className="flex-1 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">Available Packages</h3>
                  <div className="grid grid-cols-1 gap-4">
                    {REPOSITORY_TOOLS.map((tool) => {
                      const isInstalled = installedToolIds.includes(tool.id);
                      const isInstalling = installingToolId === tool.id;
                      const isSelected = selectedInstallerToolId === tool.id;
                      
                      return (
                        <div 
                          key={tool.id}
                          onClick={() => setSelectedInstallerToolId(tool.id)}
                          className={`cursor-pointer bg-zinc-900/50 border rounded-lg p-5 flex flex-col justify-between transition-all duration-300 ${
                            isSelected ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.15)] bg-emerald-950/10' : 'border-emerald-900/40 hover:border-emerald-700'
                          }`}
                        >
                          <div>
                            <div className="flex justify-between items-start mb-3">
                              <h3 className="text-emerald-300 font-bold text-lg tracking-wide">{tool.name}</h3>
                              {isInstalled ? (
                                <span className="flex items-center gap-1 text-xs text-green-500 bg-green-500/10 px-2 py-1 rounded border border-green-500/20">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Installed
                                </span>
                              ) : (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    installTool(tool);
                                  }}
                                  disabled={!!installingToolId}
                                  className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs uppercase tracking-wider transition-all active:scale-95 ${
                                    isInstalling 
                                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                                      : 'bg-emerald-950/50 hover:bg-emerald-900/80 text-emerald-400 border border-emerald-800/50 hover:border-emerald-500/50'
                                  }`}
                                >
                                  {isInstalling ? (
                                    <>
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                      Installing {installProgress}%
                                    </>
                                  ) : (
                                    <>
                                      <Download className="w-3 h-3" />
                                      Install
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                            <p className="text-emerald-600/80 text-sm">
                              {tool.description}
                            </p>
                          </div>
                          
                          {isInstalling && (
                            <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden mt-4">
                              <motion.div 
                                className="bg-emerald-500 h-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${installProgress}%` }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Details Panel */}
                <div className="w-full lg:w-80 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">Package Details</h3>
                  <AnimatePresence mode="wait">
                    {selectedInstallerToolId ? (
                      <motion.div
                        key={selectedInstallerToolId}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="bg-zinc-900/80 border border-emerald-500/30 rounded-lg p-5 h-fit sticky top-0"
                      >
                        {(() => {
                          const tool = REPOSITORY_TOOLS.find(t => t.id === selectedInstallerToolId);
                          if (!tool) return null;
                          const isInstalled = installedToolIds.includes(tool.id);

                          return (
                            <>
                              <h4 className="text-emerald-300 font-bold text-xl mb-1">{tool.name}</h4>
                              <p className="text-xs text-emerald-700 mb-4 font-mono">{tool.id}@kali-nethunter</p>
                              
                              <div className="space-y-4">
                                <div>
                                  <p className="text-[10px] uppercase tracking-widest text-emerald-600 mb-2">Dependencies</p>
                                  <div className="space-y-2">
                                    {tool.dependencies?.map(dep => {
                                      const isDepInstalled = installedDependencies.includes(dep);
                                      return (
                                        <div key={dep} className="flex items-center justify-between bg-black/40 p-2 rounded border border-emerald-900/30">
                                          <span className="text-sm font-mono text-emerald-500">{dep}</span>
                                          {isDepInstalled || isInstalled ? (
                                            <span className="text-[10px] text-green-500 flex items-center gap-1">
                                              <CheckCircle2 className="w-3 h-3" />
                                              Ready
                                            </span>
                                          ) : (
                                            <span className="text-[10px] text-amber-500 flex items-center gap-1 animate-pulse">
                                              <AlertTriangle className="w-3 h-3" />
                                              Missing
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                    {!tool.dependencies?.length && (
                                      <p className="text-xs text-emerald-800 italic">No dependencies found.</p>
                                    )}
                                  </div>
                                </div>

                                <div className="pt-4 border-t border-emerald-900/30">
                                  <p className="text-[10px] uppercase tracking-widest text-emerald-600 mb-2">Metadata</p>
                                  <div className="grid grid-cols-2 gap-2 text-[10px] text-emerald-700 font-mono">
                                    <span>Architecture:</span> <span className="text-emerald-500 text-right">arm64/amd64</span>
                                    <span>Version:</span> <span className="text-emerald-500 text-right">v2.4.1-stable</span>
                                    <span>Repo:</span> <span className="text-emerald-500 text-right">kali-rolling</span>
                                  </div>
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </motion.div>
                    ) : (
                      <div className="bg-zinc-900/30 border border-emerald-900/20 border-dashed rounded-lg p-10 text-center">
                        <Package className="w-8 h-8 text-emerald-900 mx-auto mb-3 opacity-20" />
                        <p className="text-xs text-emerald-800 uppercase tracking-widest">Select a package to view dependencies</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 lg:grid-cols-2 gap-4"
              >
                {visibleTools.map((tool) => (
                <div 
                  key={tool.id}
                  className="group bg-zinc-900/50 border border-emerald-900/40 rounded-lg p-5 hover:border-emerald-500/50 hover:bg-emerald-950/20 transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/0 group-hover:bg-emerald-500/50 transition-colors duration-300" />
                  
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-emerald-300 font-bold text-lg tracking-wide">{tool.name}</h3>
                    <button
                      onClick={() => executeTool(tool)}
                      className="flex items-center gap-2 bg-emerald-950/50 hover:bg-emerald-900/80 text-emerald-400 border border-emerald-800/50 hover:border-emerald-500/50 px-3 py-1.5 rounded text-xs uppercase tracking-wider transition-all active:scale-95"
                    >
                      <Play className="w-3 h-3" />
                      Execute
                    </button>
                  </div>
                  
                  <p className="text-emerald-600/80 text-sm mb-4 min-h-[40px]">
                    {tool.description}
                  </p>
                  
                  <div className="bg-black/50 rounded p-2 border border-emerald-900/30 flex items-center gap-2">
                    <TerminalIcon className="w-3 h-3 text-emerald-700" />
                    <code className="text-xs text-emerald-500/70 font-mono">{tool.command}</code>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

        {/* Terminal Panel */}
        <div 
          onClick={focusTerminal}
          className="h-64 border-t border-emerald-900/50 bg-black flex flex-col z-10 cursor-text"
        >
          <div className="flex items-center justify-between px-4 py-2 border-b border-emerald-900/30 bg-zinc-950">
            <div className="flex items-center gap-2 text-xs text-emerald-600 uppercase tracking-wider">
              <SquareTerminal className="w-4 h-4" />
              Terminal Output
            </div>
            <button 
              onClick={() => setTerminalOutput([])}
              className="text-xs text-emerald-700 hover:text-emerald-400 transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="flex-1 p-4 overflow-y-auto font-mono text-sm leading-relaxed">
            {terminalOutput.map((line, i) => (
              <div key={i} className={`${line.startsWith('root@') ? 'text-emerald-400' : line.startsWith('[*]') ? 'text-blue-400' : line.startsWith('[+]') ? 'text-green-400' : 'text-emerald-600'}`}>
                {line}
              </div>
            ))}
            <form onSubmit={handleCommand} className="flex items-center gap-2 text-emerald-400">
              <span className="shrink-0">root@nethunter:~#</span>
              <input
                ref={terminalInputRef}
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-emerald-400 focus:ring-0 p-0"
                autoFocus
              />
            </form>
            <div ref={terminalEndRef} />
          </div>
        </div>
      </main>
      
      {/* Disclaimer Overlay (Optional but good for context) */}
      <div className="fixed bottom-4 right-4 z-50 pointer-events-none opacity-50">
        <div className="flex items-center gap-2 text-[10px] text-emerald-700 bg-black/50 px-2 py-1 rounded border border-emerald-900/30 backdrop-blur">
          <AlertTriangle className="w-3 h-3" />
          SIMULATED ENVIRONMENT
        </div>
      </div>
    </div>
  );
}
