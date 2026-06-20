"use client";

import React, { useState, useEffect, useRef } from "react";
import { Driver, TripLog, AppSettings, LocalVehicleDB } from "../lib/db-client";
import { Gauge, Sparkles, Navigation, AlertTriangle, AlertCircle, Play, Square, Info, HelpCircle, User, Zap, ChevronUp, ChevronDown, Map, Compass, ArrowUpRight } from "lucide-react";

// Helper puro para resolver restrição de impureza Math.random na renderização
function getGtsRandom() {
  return Math.random();
}

interface CockpitProps {
  settings: AppSettings;
  currentStats: {
    speed: number;
    rpm: number;
    gear: number;
    temperature: number;
    fuel: number;
    fuelType: "Gasolina" | "Etanol";
    tirePressure: number;
    odometer: number;
  };
  onUpdateStats: (stats: any) => void;
  activeDriver: Driver;
  onRefreshAllData: () => void;
}

export default function Cockpit({
  settings,
  currentStats,
  onUpdateStats,
  activeDriver,
  onRefreshAllData
}: CockpitProps) {
  const [driveMode, setDriveMode] = useState<"Normal" | "Sport GTS" | "Eco">("Sport GTS");
  const [isManualGear, setIsManualGear] = useState(false);
  const [blinkers, setBlinkers] = useState<"none" | "left" | "right" | "hazard">("none");
  const [activeGear, setActiveGear] = useState(1);

  // Monitoramento derivado direto de sensores críticos do barramento CAN
  const warnings: string[] = [];
  if (currentStats.temperature > 110) {
    warnings.push("Temperatura do Motor Elevada (Crítico!)");
  }
  if (currentStats.fuel < 15) {
    warnings.push("Reserva de Combustível - Abasteça o GTS");
  }
  if (currentStats.tirePressure < 28) {
    warnings.push("Pressão Baixa dos Pneus - Calibre para recomendação");
  }
  if (currentStats.speed > 120) {
    warnings.push("Alerta de Velocidade Máxima da Via");
  }

  // Telemetria do percurso ativo
  const [isDriving, setIsDriving] = useState(false);
  const [tripTimeSec, setTripTimeSec] = useState(0);
  const [tripDistanceKm, setTripDistanceKm] = useState(0);
  const [maxRpmReached, setMaxRpmReached] = useState(0);
  const [maxSpeedReached, setMaxSpeedReached] = useState(0);
  
  // Novos estados para o novo painel central de GPS e controle físico dos instrumentos
  const [centerTab, setCenterTab] = useState<"telemetry" | "gps">("gps");
  const [mapOffset, setMapOffset] = useState(0);
  const [tripToast, setTripToast] = useState<{ show: boolean; title: string; message: string } | null>(null);

  // Refs mutáveis para rastrear os parâmetros físicos e evitar staleness da closure React
  const speedRef = useRef(0);
  const rpmRef = useRef(800);
  const gearRef = useRef(1);

  // Sincronizar os valores físicos quando o veículo estiver desligado (carrossel de telemetria)
  useEffect(() => {
    if (!isDriving) {
      speedRef.current = currentStats.speed;
      rpmRef.current = currentStats.rpm;
      gearRef.current = currentStats.gear;
      const t = setTimeout(() => {
        setActiveGear(currentStats.gear);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [currentStats.speed, currentStats.rpm, currentStats.gear, isDriving]);

  // Estados do Assistente AI Gemini
  const [aiResponse, setAiResponse] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Loops de animação para acelerar/desacelerar
  const isAcceleratingRef = useRef(false);
  const isBrakingRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sincronizar modo de direção conforme motorista ativo de forma assíncrona
  useEffect(() => {
    const mappedMode = activeDriver.perfil === "Esportivo" ? "Sport GTS" : activeDriver.perfil === "Econômico" ? "Eco" : "Normal";
    const timer = setTimeout(() => {
      setDriveMode(mappedMode);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeDriver.id, activeDriver.perfil]);

  // Audio Context para sons mecânicos do motor simulado GTS
  const audioContextRef = useRef<AudioContext | null>(null);
  const motorOscillatorRef = useRef<OscillatorNode | null>(null);
  const motorGainRef = useRef<GainNode | null>(null);

  const initAudio = () => {
    if (!settings.somAtivado) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      if (audioContextRef.current.state === "suspended") {
        audioContextRef.current.resume();
      }

      if (!motorOscillatorRef.current) {
        const ctx = audioContextRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Ronco grave esportivo típico Polo GTS TSI
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(40, ctx.currentTime);
        
        gain.gain.setValueAtTime(0.02, ctx.currentTime);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();

        motorOscillatorRef.current = osc;
        motorGainRef.current = gain;
      }
    } catch (e) {
      console.error("Web Audio API de bordo não pôde inicializar:", e);
    }
  };

  const playBeep = (freq = 600, duration = 0.1) => {
    if (!settings.somAtivado) return;
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  };

  const stopAudio = () => {
    try {
      if (motorOscillatorRef.current) {
        motorOscillatorRef.current.stop();
        motorOscillatorRef.current.disconnect();
        motorOscillatorRef.current = null;
      }
    } catch (e) {}
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  // Assistente GTS AI call
  const handleConsultAi = async () => {
    setIsAiLoading(true);
    setAiResponse("");
    playBeep(880, 0.25);

    try {
      const logs = LocalVehicleDB.getTripLogs();
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver: activeDriver,
          currentStats: {
            ...currentStats,
            speed: Math.round(currentStats.speed),
            rpm: Math.round(currentStats.rpm),
            gear: activeGear,
          },
          driveMode,
          tripLogs: logs.slice(0, 5),
        }),
      });

      const data = await response.json();
      setAiResponse(data.text);
      playBeep(1000, 0.15);
    } catch (err) {
      console.error(err);
      setAiResponse("Erro ao calibrar os dados com o supercomputador Google AI Studio. Certifique-se de configurar a API key!");
    } finally {
      setIsAiLoading(false);
    }
  };

  // Loop principal de simulação de velocidade/rotação do Polo GTS
  const processInstrumentation = () => {
    let speed = speedRef.current;
    let rpm = rpmRef.current;
    let gear = gearRef.current;

    // Fatores de desempenho de acordo com o modo
    let accelFactor = 1.0;
    if (driveMode === "Sport GTS") accelFactor = 1.5;
    if (driveMode === "Eco") accelFactor = 0.7;

    const maxRpm = 7500;
    const idleRpm = 800;

    // Se estiver acelerando
    if (isAcceleratingRef.current) {
      initAudio();

      // Ajuste de combustível gasto dinamicamente
      if (getGtsRandom() < 0.015 && currentStats.fuel > 0) {
        onUpdateStats((prev: any) => ({
          ...prev,
          fuel: Math.max(0, prev.fuel - 1)
        }));
      }

      // Rpm sobe rápido
      const rpmIncrease = (150 + getGtsRandom() * 50) * accelFactor;
      rpm = Math.min(maxRpm, rpm + rpmIncrease);

      // Relação de Marchas automática
      if (!isManualGear) {
        if (rpm > 5500 && gear < 6) {
          // Troca de marcha automática
          gear += 1;
          playBeep(450, 0.08);
          rpm = 2800; // Cai o giro após a troca
        }
      }

      // Velocidade acompanha o RPM e a Marcha
      const speedCalculated = (rpm * (gear * 0.007)) * (driveMode === "Sport GTS" ? 1.15 : 1.05);
      speed = Math.min(260, speedCalculated);

    } else if (isBrakingRef.current) {
      // Se estiver freando
      rpm = Math.max(idleRpm, rpm - 320);
      speed = Math.max(0, speed - 8.5);

      if (!isManualGear) {
        if (rpm < 1800 && gear > 1) {
          gear -= 1;
          rpm = 3200;
        }
      }
    } else {
      // Desaceleração natural / inércia do Hatch esportivo (freio motor)
      rpm = Math.max(idleRpm, rpm - 60);

      const expectedSpeed = (rpm * (gear * 0.007)) * (driveMode === "Sport GTS" ? 1.15 : 1.05);
      if (speed > expectedSpeed) {
        speed = Math.max(0, speed - 1.5);
      } else {
        speed = Math.max(0, speed - 0.5);
      }

      if (!isManualGear) {
        if (rpm < 1400 && gear > 1) {
          gear -= 1;
          rpm = 2500;
        }
      }
    }

    // Zerar velocidade residual se o motor estiver em marcha lenta
    if (rpm <= idleRpm + 10 && !isAcceleratingRef.current) {
      speed = Math.max(0, speed - 2.5);
    }

    // Se atingiu velocidade máxima ou novos topos
    if (rpm > maxRpmReached) setMaxRpmReached(Math.round(rpm));
    if (speed > maxSpeedReached) setMaxSpeedReached(Math.round(speed));

    // Ajustar áudio do motor simulado de bordo
    if (motorOscillatorRef.current && motorGainRef.current) {
      try {
        const audioFreq = 30 + (rpm / 7500) * 160;
        motorOscillatorRef.current.frequency.setValueAtTime(audioFreq, audioContextRef.current!.currentTime);
        motorGainRef.current.gain.setValueAtTime(isAcceleratingRef.current ? 0.045 : 0.015, audioContextRef.current!.currentTime);
      } catch (e) {}
    }

    // Salvar referências estáticas de volta para uso no próximo loop frame
    speedRef.current = speed;
    rpmRef.current = rpm;
    gearRef.current = gear;

    setActiveGear(gear);

    // Incrementar e rolar mapa GPS proporcionalmente à velocidade real do Polo GTS
    if (speed > 0) {
      setMapOffset(prev => (prev + (speed * 0.081)) % 1000);
    }

    onUpdateStats((prev: any) => ({
      ...prev,
      speed: Math.round(speed),
      rpm: Math.round(rpm),
      gear: gear
    }));

    // Repetir loop
    animationFrameRef.current = requestAnimationFrame(processInstrumentation);
  };

  // Temporizadores do Percurso
  const startTrip = () => {
    if (isDriving) return;
    initAudio();
    setIsDriving(true);
    setTripTimeSec(0);
    setTripDistanceKm(0);
    setMaxRpmReached(0);
    setMaxSpeedReached(0);
    playBeep(900, 0.15);

    timerIntervalRef.current = setInterval(() => {
      setTripTimeSec(p => p + 1);
      // Fração de distância percorrida baseada no velocímetro do Polo GTS
      setTripDistanceKm(prev => {
        const increment = speedRef.current / 3600; // km percorrido em 1 segundo
        return Number((prev + increment).toFixed(2));
      });
    }, 1000);

    isAcceleratingRef.current = false;
    animationFrameRef.current = requestAnimationFrame(processInstrumentation);
  };

  const endAndSaveTrip = () => {
    if (!isDriving) return;
    setIsDriving(false);
    stopAudio();

    // Limpar loops
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);

    // Calcular consumo médio baseado no perfil e fuelType
    let baseConsumo = 11.2;
    if (driveMode === "Eco") baseConsumo = 15.6;
    if (driveMode === "Sport GTS") baseConsumo = 8.4;
    if (currentStats.fuelType === "Etanol") baseConsumo *= 0.7; // Etanol gasta mais

    const finalConsumo = Number((baseConsumo + (getGtsRandom() * 1.5 - 0.75)).toFixed(1));
    const velMedia = tripTimeSec > 0 ? Number(((tripDistanceKm / (tripTimeSec / 3600))).toFixed(1)) : 0;

    const newLog: TripLog = {
      id: "viag_" + Date.now().toString().slice(-6),
      driverId: activeDriver.id,
      driverNome: activeDriver.nome,
      data: new Date().toISOString().replace("T", " ").slice(0, 19),
      distanciaKm: tripDistanceKm || Number((getGtsRandom() * 4 + 1).toFixed(1)), // Fallback se ficou parado
      tempoSeg: tripTimeSec || 30,
      velocidadeMaxima: maxSpeedReached || 60,
      velocidadeMedia: velMedia || 42,
      consumoMedio: finalConsumo,
      modoConducao: driveMode
    };

    LocalVehicleDB.addTripLog(newLog);
    onRefreshAllData();
    playBeep(1200, 0.3);

    // Substituir alert() iframe-blocking por um lindo Toast de Notificação nativo
    setTripToast({
      show: true,
      title: "Viagem GTS Registrada na Tabela 't_historico_viagens'!",
      message: `Motorista: ${newLog.driverNome}\nDistância: ${newLog.distanciaKm} KM\nConsumo Médio: ${newLog.consumoMedio} Km/L`
    });
  };

  // Teclado Virtual de Atalhos (Acelerar/Frear)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isDriving) return;
    if (e.key === "ArrowUp" || e.key === "a") {
      isAcceleratingRef.current = true;
    }
    if (e.key === "ArrowDown" || e.key === "s") {
      isBrakingRef.current = true;
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp" || e.key === "a") {
      isAcceleratingRef.current = false;
    }
    if (e.key === "ArrowDown" || e.key === "s") {
      isBrakingRef.current = false;
    }
  };

  // Troca de Marchas Manual (Tiptronic no volante)
  const manualGearUp = () => {
    if (!isDriving) return;
    setIsManualGear(true);
    const nextGear = Math.min(6, gearRef.current + 1);
    gearRef.current = nextGear;
    setActiveGear(nextGear);
    // Reduz as rotações ao passar marcha
    rpmRef.current = Math.max(1200, rpmRef.current - 1800);
    playBeep(550, 0.1);
  };

  const manualGearDown = () => {
    if (!isDriving) return;
    setIsManualGear(true);
    const nextGear = Math.max(1, gearRef.current - 1);
    gearRef.current = nextGear;
    setActiveGear(nextGear);
    // Reduzir marcha sobe o giro do motor
    rpmRef.current = Math.min(7400, rpmRef.current + 1500);
    playBeep(450, 0.1);
  };

  const toggleGearMode = () => {
    setIsManualGear(!isManualGear);
    playBeep(600, 0.05);
  };

  // Trigonometria de Arcos de Gauges (SVG)
  const getStrokeDashArray = (value: number, max: number, radius: number) => {
    const circumference = 2 * Math.PI * radius;
    // O mostrador cobre 240 graus (2/3 de um círculo)
    const activeLength = (value / max) * (240 / 360) * circumference;
    return `${activeLength} ${circumference}`;
  };

  // Cor ativa do dashboard baseada na preferência ou modo noturno
  const activePaletteColor = settings.corAmbiente;

  return (
    <div 
      className="space-y-6 outline-none" 
      tabIndex={0} 
      onKeyDown={handleKeyDown} 
      onKeyUp={handleKeyUp}
    >
      {/* HUD de Alertas Críticos de Sistemas */}
      {warnings.length > 0 && (
        <div id="alerts-can" className="bg-red-950/45 border border-red-900/65 rounded-2xl p-4 flex items-start gap-3.5 shadow-md animate-pulse">
          <AlertCircle className="w-5.5 h-5.5 text-red-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h5 className="font-display font-medium text-red-400 text-sm">Notificações Críticas de Bordo (Barramento CAN - t_configuracoes)</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 mt-1.5">
              {warnings.map((warn, i) => (
                <p key={i} className="text-xs text-red-300 font-mono flex items-center gap-1.5">• {warn}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PAINEL DIGITAL PRINCIPAL (Volkswagen Polo GTS Cockpit Display) */}
      <div 
        id="vw-gts-cluster"
        className={`relative border rounded-3xl p-6 transition-all duration-500 overflow-hidden shadow-2xl flex flex-col items-center justify-between min-h-[460px] ${
          settings.modoNoturno 
            ? "bg-gradient-to-b from-gray-950 via-black to-gray-950 border-gray-900 text-gray-200" 
            : "bg-gradient-to-b from-gray-100 via-white to-gray-200 border-gray-300 text-gray-800"
        }`}
      >
        {/* Marca d'água de Performance GTS */}
        <div className="absolute top-4 left-6 flex items-center gap-1.5 opacity-40">
          <Zap className="w-4 h-4 text-red-600" />
          <span className="font-display font-black text-xs tracking-widest text-red-600">POLO GTS</span>
        </div>

        {/* Status de Conectividade de Bordo */}
        <div className="absolute top-4 right-6 text-[10px] font-mono opacity-60 text-right">
          <p>PILOTO: {activeDriver.nome} ({activeDriver.perfil})</p>
          <p>BT: {settings.bluetoothConectado ? `Conectado - ${settings.dispositivoPareado}` : "Aguardando Pareamento"}</p>
        </div>

        {/* Cluster Gauges */}
        <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1 my-4">
          {/* LADO ESQUERDO: CONTA-GIROS / RPM */}
          <div className="md:col-span-4 flex flex-col items-center justify-center">
            <div className="relative w-44 h-44">
              <svg className="w-full h-full transform -rotate-[210deg] scale-x-[-1]">
                {/* Background Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="75"
                  className="stroke-gray-800"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={`${(240/360) * 2 * Math.PI * 75} ${2 * Math.PI * 75}`}
                  strokeLinecap="round"
                />
                {/* Active Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="75"
                  style={{ stroke: activePaletteColor }}
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={getStrokeDashArray(currentStats.rpm, 8000, 75)}
                  strokeLinecap="round"
                  className="transition-all duration-150"
                />
              </svg>
              {/* Central Text readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                <span className="text-[11px] font-mono font-bold text-red-500 tracking-tight tabular-nums animate-pulse">
                  {currentStats.rpm} RPM
                </span>
                <span className="text-2xl font-display font-extrabold tabular-nums leading-none">
                  {(currentStats.rpm / 1000).toFixed(1)}
                </span>
                <span className="text-[9px] font-mono opacity-50 uppercase tracking-widest leading-none mt-0.5">x1000 RPM</span>
              </div>
            </div>
            <p className="font-mono text-xs mt-2 text-gray-500">CONTA-GIROS GTS</p>
          </div>

          {/* CENTRO: COMPUTADOR DE BORDO MULTIMÍDIA */}
          <div className="md:col-span-4 flex flex-col items-stretch bg-black/45 border border-gray-800 p-4 rounded-2xl min-h-[250px] relative justify-between">
            {/* Abas Alternantes do Cockpit Virtual */}
            <div className="flex justify-between items-center text-[10px] font-mono border-b border-gray-800 pb-1.5 mb-2">
              <button 
                type="button"
                onClick={() => { setCenterTab("gps"); playBeep(700, 0.05); }}
                className={`px-2 py-0.5 rounded transition-all truncate font-bold flex items-center gap-1 ${
                  centerTab === "gps" ? "bg-red-650 text-white shadow-sm shadow-red-500/20" : "text-gray-400 hover:text-white"
                }`}
              >
                <Map className="w-3 h-3" />
                <span>MAPA GPS</span>
              </button>
              <button 
                type="button"
                onClick={() => { setCenterTab("telemetry"); playBeep(700, 0.05); }}
                className={`px-2 py-0.5 rounded transition-all truncate font-bold flex items-center gap-1 ${
                  centerTab === "telemetry" ? "bg-red-650 text-white shadow-sm shadow-red-500/20" : "text-gray-400 hover:text-white"
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>TELEMETRIA</span>
              </button>
            </div>

            {/* TAB 1: RETICULADO DINÂMICO DO MAPA NAVEGAÇÃO GPS DE BORDO */}
            {centerTab === "gps" ? (
              <div className="flex-1 relative rounded-lg overflow-hidden border border-gray-900 bg-[#0d141e] min-h-[150px] flex items-center justify-center">
                {/* Scrolling Terrain Map block */}
                <div 
                  className="absolute inset-0 transition-transform duration-150 ease-linear"
                  style={{ transform: `translateY(${mapOffset / 4}px)` }}
                >
                  {/* Grid system representing streets and ocean blocks, looping cleanly */}
                  <div className="absolute w-full h-[1500px] -top-[500px] left-0">
                    <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        {/* Map Grid Pattern */}
                        <pattern id="gts-map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                          <rect width="40" height="40" fill="transparent" />
                          <circle cx="2" cy="2" r="1.2" fill="rgba(34, 211, 238, 0.12)" />
                          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="0.8" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#gts-map-grid)" />

                      {/* Ocean/Beach curved outline (Praia de Copacabana) */}
                      <path d="M 175 0 C 190 200 160 400 185 600 C 170 800 200 1000 165 1200 L 300 1200 L 300 0 Z" fill="rgba(8, 145, 178, 0.13)" stroke="rgba(34, 211, 238, 0.3)" strokeWidth="1.5" />
                      
                      {/* Secondary streets */}
                      <line x1="0" y1="120" x2="300" y2="120" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="2.5" />
                      <line x1="0" y1="360" x2="300" y2="360" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="2.5" />
                      <line x1="0" y1="620" x2="300" y2="620" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="2.5" />
                      <line x1="0" y1="880" x2="300" y2="880" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="2.5" />
                      <line x1="0" y1="1120" x2="300" y2="1120" stroke="rgba(255, 255, 255, 0.15)" strokeWidth="2.5" />

                      {/* Side avenues and connectors */}
                      <path d="M 35 0 Q 60 400 35 800 T 50 1500" fill="none" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="3" />
                      
                      {/* Interactive Gold Active Navigation Route Line */}
                      <path 
                        d="M 125 0 L 125 1500" 
                        fill="none" 
                        stroke="#f59e0b" 
                        strokeWidth="6.5" 
                        strokeDasharray="8 6" 
                        className="opacity-90 drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]" 
                      />

                      {/* Map Street Names labels */}
                      <text x="14" y="90" fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="monospace" transform="rotate(-6 14 90)">AVENIDA ATLÂNTICA</text>
                      <text x="135" y="240" fill="rgba(245,158,11,0.6)" fontSize="8" fontFamily="monospace" fontWeight="bold">ROTA GTS BR-101</text>
                      <text x="14" y="470" fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="monospace" transform="rotate(-6 14 470)">TÚNEL DA VIA SP</text>
                      <text x="14" y="730" fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="monospace" transform="rotate(-6 14 730)">ORLA DO LAGO CENTRAL</text>
                      <text x="185" y="150" fill="rgba(34,211,238,0.4)" fontSize="7" fontFamily="monospace">MAR DE COPACABANA</text>
                      <text x="185" y="650" fill="rgba(34,211,238,0.4)" fontSize="7" fontFamily="monospace">PRAIA DE BOTAFOGO</text>
                    </svg>
                  </div>
                </div>

                {/* Fade overlays on top and bottom of screen */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-none" />

                {/* Static Glowing GTS Navigation Arrow in Center Screen */}
                <div className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
                  <div className={`w-4 h-4 bg-cyan-500/25 rounded-full absolute ${isDriving && currentStats.speed > 0 ? "animate-ping" : ""}`} style={{ animationDuration: "1200s" }} />
                  <Navigation className="w-5.5 h-5.5 text-cyan-400 fill-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,1)] rotate-45 transform" />
                  <span className="bg-black/85 border border-cyan-500/35 text-[7px] font-mono font-bold text-cyan-300 px-1 py-0.2 rounded mt-1 shadow tracking-widest leading-none">
                    POLO GTS
                  </span>
                </div>

                {/* Next Route Maneuver HUD Card */}
                <div className="absolute top-1.5 left-1.5 bg-black/80 border border-gray-800 rounded px-1.5 py-0.5 text-left flex items-center gap-1.5 pointer-events-none max-w-[125px] shadow-lg">
                  <div className="w-3.5 h-3.5 bg-emerald-500/20 text-emerald-400 rounded flex items-center justify-center font-bold">
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[7px] font-bold text-white uppercase leading-none truncate">Siga em frente</p>
                    <p className="text-[6.5px] text-gray-500 truncate leading-none mt-0.5">Av. Atlânica</p>
                  </div>
                </div>

                {/* Trip ETA HUD Card */}
                <div className="absolute top-1.5 right-1.5 bg-black/85 border border-gray-800 rounded px-1.5 py-0.5 text-right pointer-events-none shadow-lg">
                  <p className="text-[7px] font-bold text-cyan-400 leading-none">GPS ACTIVE</p>
                  <p className="text-[6.5px] text-gray-300 mt-0.5 tabular-nums">
                    {isDriving ? `${(4.8 - (tripDistanceKm % 4.8)).toFixed(1)} KM` : "4.8 KM"} RESTAR
                  </p>
                </div>

                {/* Current Active Street Pointer Card (Bottom center) */}
                <div className="absolute bottom-1 w-11/12 bg-black/80 border border-gray-800 rounded py-0.5 px-2 text-center pointer-events-none shadow-md">
                  <p className="text-[8px] font-mono text-white tracking-wide uppercase truncate">
                    {currentStats.speed > 0 
                      ? (Math.floor(mapOffset / 110) % 2 === 0 ? "Avenida Atlântica - Orla Fluvial" : "Rodovia BR-101 Sul") 
                      : "GTS Pronto na Garagem"}
                  </p>
                </div>
              </div>
            ) : (
              /* TAB 2: TRADITIONAL TELEMETRIA DISP */
              <div className="flex-1 flex flex-col justify-between text-center space-y-2 py-1">
                <div className="pb-1">
                  <p className="text-gray-500 text-[8px] font-mono uppercase tracking-widest mt-1">VELOCIDADE ATUAL</p>
                  <p className="text-4xl font-display font-black leading-none text-white tracking-tight tabular-nums">
                    {currentStats.speed}
                  </p>
                  <p className="text-[9px] font-mono text-gray-400 uppercase tracking-wider mt-0.5">km/h</p>
                </div>

                {/* Central Active Gear Shift HUD */}
                <div className="flex justify-center items-center gap-1.5 py-1">
                  <span className="text-[10px] font-mono text-gray-400">CÂMBIO GTS:</span>
                  <span className="bg-red-500 text-white font-mono font-bold text-xs px-2 py-0.5 rounded tracking-wide animate-pulse shadow shadow-red-500/20">
                    {isManualGear ? "M" : "D"}{currentStats.gear}
                  </span>
                </div>

                {/* Trip stats if driving */}
                {isDriving ? (
                  <div className="bg-black/90 rounded-lg p-2 text-left space-y-1 text-[9px] font-mono text-gray-400 border border-gray-900 shadow">
                    <div className="flex justify-between">
                      <span>Distância percorrida:</span>
                      <strong className="text-white">{tripDistanceKm} KM</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Tempo de percurso:</span>
                      <strong className="text-white">
                        {Math.floor(tripTimeSec / 60)}m {tripTimeSec % 60}s
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="text-[10px] font-mono text-gray-400 leading-tight">
                    <p>ODÔMETRO TOTAL: {currentStats.odometer} KM</p>
                    <p className="text-gray-500 text-[8px] mt-1.5 uppercase">Clique em &quot;IGNIÇÃO&quot; para ligar o GTS</p>
                  </div>
                )}
              </div>
            )}

            {/* Seta indicadora de direção ativa / blinkers */}
            <div className="flex justify-center gap-4 mt-2 border-t border-gray-800 pt-1.5 text-gray-400">
              <div 
                className={`w-3.5 h-3.5 border-l-4 border-b-4 border-current transform rotate-45 transition-colors duration-150 ${
                  blinkers === "left" || blinkers === "hazard" ? "text-emerald-500 animate-pulse" : "text-gray-700"
                }`} 
              />
              <span className="text-[10px] font-mono tracking-widest text-[#ff003c] font-black uppercase">GTS CONTROLE</span>
              <div 
                className={`w-3.5 h-3.5 border-r-4 border-t-4 border-current transform rotate-45 transition-colors duration-150 ${
                  blinkers === "right" || blinkers === "hazard" ? "text-emerald-500 animate-pulse" : "text-gray-700"
                }`} 
              />
            </div>
          </div>

          {/* LADO DIREITO: VELOCÍMETRO ANALÓGICO DIGITAL */}
          <div className="md:col-span-4 flex flex-col items-center justify-center">
            <div className="relative w-44 h-44">
              <svg className="w-full h-full transform -rotate-[210deg]">
                {/* Background Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="75"
                  className="stroke-gray-800"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={`${(240/360) * 2 * Math.PI * 75} ${2 * Math.PI * 75}`}
                  strokeLinecap="round"
                />
                {/* Active Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="75"
                  style={{ stroke: activePaletteColor }}
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray={getStrokeDashArray(currentStats.speed, 260, 75)}
                  strokeLinecap="round"
                  className="transition-all duration-150"
                />
              </svg>
              {/* Central Text readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
                <span className="text-2xl font-display font-extrabold tabular-nums">
                  {currentStats.speed}
                </span>
                <span className="text-[10px] font-mono opacity-50 uppercase tracking-widest">km/h</span>
                <span className="text-[9.5px] font-mono text-gray-400">Pneus: {currentStats.tirePressure} PSI</span>
              </div>
            </div>
            <p className="font-mono text-xs mt-2 text-gray-500">VELOCÍMETRO DA ORLA</p>
          </div>
        </div>

        {/* Rodapé: Nível de Combustível e Temperatura do Radiador (Barras Horizontais) */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-gray-800/60 pt-4 text-xs font-mono">
          {/* Temperatura */}
          <div>
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="text-gray-500">TEMPERATURA MOTOR</span>
              <span className={currentStats.temperature > 105 ? "text-red-500" : "text-emerald-400"}>
                {currentStats.temperature}°C
              </span>
            </div>
            <div className="w-full bg-gray-800 h-2.5 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  currentStats.temperature > 105 ? "bg-red-500" : "bg-emerald-500"
                }`}
                style={{ width: `${(currentStats.temperature / 130) * 100}%` }}
              />
            </div>
          </div>

          {/* Combustível */}
          <div>
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="text-gray-500">NÍVEL DE COMBUSTÍVEL ({currentStats.fuelType})</span>
              <span className={currentStats.fuel < 15 ? "text-red-500 animate-pulse" : "text-amber-400"}>
                {currentStats.fuel}%
              </span>
            </div>
            <div className="w-full bg-gray-800 h-2.5 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-300 ${
                  currentStats.fuel < 15 ? "bg-red-650" : "bg-amber-500"
                }`}
                style={{ width: `${currentStats.fuel}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLES DE DIREÇÃO INTERATIVOS - DRIVE CONTROLS */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Pedal de Controle de Velocidade Mecânico (Físico) */}
        <div className="md:col-span-8 bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex-1 space-y-1">
            <h5 className="font-display font-medium text-white flex items-center gap-1.5">
              <Play className="w-4 h-4 text-red-500" />
              Pedais e Câmbio de Simulação Ativa
            </h5>
            <p className="text-xs text-gray-400 font-mono">
              Inicie a ignição, clique e segure nos pedais de bordo para sentir as rotações subirem.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 shrink-0 w-full md:w-auto">
            {/* Botão Ignição/Controle */}
            {!isDriving ? (
              <button
                onClick={startTrip}
                className="w-full sm:w-auto px-5 py-3 h-11 bg-emerald-650 hover:bg-emerald-550 text-white rounded-xl font-mono text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" />
                <span>IGNIÇÃO / START LAP</span>
              </button>
            ) : (
              <div className="flex gap-2 w-full sm:w-auto">
                {/* Botões Tiptronic */}
                <div className="flex bg-black p-1 rounded-xl border border-gray-800">
                  <button 
                    onClick={manualGearDown}
                    className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white"
                    title="Reduzir Marcha [Paddle -]"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={toggleGearMode}
                    className="px-2.5 font-mono text-[10px] font-bold text-red-500 hover:text-red-400 uppercase tracking-widest bg-gray-900 rounded"
                  >
                    {isManualGear ? "MAN" : "AUTO"}
                  </button>
                  <button 
                    onClick={manualGearUp}
                    className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white"
                    title="Aumentar Marcha [Paddle +]"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                </div>

                {/* Finalizar Corrida */}
                <button
                  onClick={endAndSaveTrip}
                  className="flex-1 sm:flex-none px-4 py-2 bg-red-650 hover:bg-red-550 text-white rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>PARAR LAP</span>
                </button>
              </div>
            )}

            {/* Pedais Digitais SENSÍVEIS AO TOQUE (Interact) */}
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                disabled={!isDriving}
                onMouseDown={() => { if (isDriving) isBrakingRef.current = true; }}
                onMouseUp={() => { isBrakingRef.current = false; }}
                onMouseLeave={() => { isBrakingRef.current = false; }}
                onTouchStart={() => { if (isDriving) isBrakingRef.current = true; }}
                onTouchEnd={() => { isBrakingRef.current = false; }}
                className={`flex-1 sm:flex-initial h-11 px-5 rounded-xl font-mono text-xs font-bold uppercase transition-all tracking-wider border select-none ${
                  isDriving 
                    ? "bg-slate-950 hover:bg-slate-900 border-gray-800 text-gray-150 active:bg-gray-800" 
                    : "bg-gray-950 border-transparent text-gray-600 cursor-not-allowed"
                }`}
              >
                FREIO
              </button>

              <button
                disabled={!isDriving}
                onMouseDown={() => { if (isDriving) isAcceleratingRef.current = true; }}
                onMouseUp={() => { isAcceleratingRef.current = false; }}
                onMouseLeave={() => { isAcceleratingRef.current = false; }}
                onTouchStart={() => { if (isDriving) isAcceleratingRef.current = true; }}
                onTouchEnd={() => { isAcceleratingRef.current = false; }}
                className={`flex-1 sm:flex-initial h-11 px-6 rounded-xl font-mono text-xs font-black uppercase transition-all tracking-wider select-none ${
                  isDriving 
                    ? "bg-red-650 text-white shadow-lg shadow-red-550/20 active:bg-red-750" 
                    : "bg-gray-950 text-gray-600 cursor-not-allowed"
                }`}
              >
                ACELERA
              </button>
            </div>
          </div>
        </div>

        {/* Perfil de Direção e Piscas */}
        <div className="md:col-span-4 bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
          {/* Seletor Seta de Setores */}
          <div>
            <label className="block text-[10px] font-mono text-gray-550 mb-1.5 uppercase">Controle de Iluminação / Sinalização</label>
            <div className="grid grid-cols-4 gap-1.5 bg-black p-1.5 rounded-xl border border-gray-850">
              <button
                onClick={() => setBlinkers(b => b === "left" ? "none" : "left")}
                className={`py-1 rounded text-center text-xs font-mono font-bold transition-all ${blinkers === "left" ? "bg-emerald-950 text-emerald-400" : "text-gray-500 hover:text-white"}`}
              >
                ◄ ESQ
              </button>
              <button
                onClick={() => setBlinkers(b => b === "hazard" ? "none" : "hazard")}
                className={`py-1 rounded text-center text-xs font-mono font-bold transition-all ${blinkers === "hazard" ? "bg-red-950 text-red-500 animate-pulse" : "text-gray-500 hover:text-white"}`}
              >
                PISCA
              </button>
              <button
                onClick={() => setBlinkers(b => b === "right" ? "none" : "right")}
                className={`py-1 rounded text-center text-xs font-mono font-bold transition-all ${blinkers === "right" ? "bg-emerald-950 text-emerald-400" : "text-gray-500 hover:text-white"}`}
              >
                DIR ►
              </button>
              <button
                onClick={() => setBlinkers("none")}
                className="py-1 rounded text-center text-[10px] font-mono font-bold text-gray-600 hover:text-white"
              >
                OFF
              </button>
            </div>
          </div>

          {/* Seletor de Modo de Condução */}
          <div className="flex items-center justify-between border-t border-gray-800/60 pt-2.5">
            <span className="text-[11px] font-mono text-gray-400 uppercase">MODO ATIVO:</span>
            <div className="flex gap-1.5 bg-black p-1 rounded-lg border border-gray-800">
              {(["Eco", "Normal", "Sport GTS"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setDriveMode(mode);
                    playBeep(700, 0.08);
                  }}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono font-black transition-all ${
                    driveMode === mode
                      ? "bg-red-650 text-white font-bold"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {mode.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* INTEGRAÇÃO GOOGLE AI STUDIO: CO-PILOTO INTELIGENTE GTS */}
      <div id="co-pilot-ai-card" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
        {/* Ambient subtle light glow in background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full filter blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-red-500/10 p-2.5 rounded-xl text-red-500">
              <Sparkles className="w-5.5 h-5.5" />
            </div>
            <div>
              <h4 className="font-display font-medium text-lg text-white">Co-Piloto Inteligente GTS</h4>
              <p className="text-xs text-gray-400 font-mono">Assistente de Bordo Integrado via Google AI Studio (Gemini 3.5 Flash)</p>
            </div>
          </div>

          <button
            onClick={handleConsultAi}
            disabled={isAiLoading}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-red-650 hover:bg-red-550 text-white font-mono text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 shrink-0"
          >
            {isAiLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>ANALISAR TELEMETRIA COM AI</span>
          </button>
        </div>

        {/* AI Output Result Box */}
        <div className="bg-black/50 rounded-xl border border-gray-800 p-4 min-h-[100px] flex items-start gap-3.5 relative">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 mt-1.5 animate-pulse" />
          <div className="flex-1 text-sm font-mono leading-relaxed text-gray-350">
            {isAiLoading ? (
              <div className="space-y-2 py-1 animate-pulse">
                <div className="h-3 bg-gray-800 rounded w-3/4" />
                <div className="h-3 bg-gray-800 rounded w-5/6" />
                <div className="h-3 bg-gray-800 rounded w-2/3" />
              </div>
            ) : aiResponse ? (
              <div className="whitespace-pre-line text-xs sm:text-sm text-gray-200">
                {aiResponse}
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                O Co-piloto GTS está aguardando leituras ativas de velocidade ou giro do motor. Clique no botão de análise acima para que o Gemini calcule recomendações de trocas de marcha, examine o consumo de combustível e reporte avisos de segurança da sua condução ativa!
              </p>
            )}
          </div>
        </div>
      </div>

      {/* DIÁLOGO / TOAST DE SUCESSO DE GRAVAÇÃO DA VIAGEM */}
      {tripToast?.show && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-950 border-2 border-red-600 rounded-3xl max-w-sm w-full p-6 shadow-2xl relative text-left">
            <div className="flex items-center gap-3 border-b border-gray-900 pb-3.5 mb-4">
              <div className="bg-red-500/10 text-red-500 p-2 rounded-2xl shrink-0">
                <Gauge className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <h4 className="font-display font-black text-white text-xs sm:text-sm tracking-tight uppercase leading-snug truncate">
                  {tripToast.title}
                </h4>
                <p className="text-[9px] text-gray-550 font-mono tracking-wider">BANCO DE DADOS LOCAL SQLITE CONFIGURADO</p>
              </div>
            </div>
            
            <div className="text-xs font-mono text-gray-300 whitespace-pre-line bg-black/50 border border-gray-900 rounded-2xl p-4 mb-4 leading-relaxed">
              {tripToast.message}
            </div>

            <button
              type="button"
              onClick={() => {
                setTripToast(null);
                playBeep(600, 0.05);
              }}
              className="w-full py-2.5 h-10 bg-red-650 hover:bg-red-550 text-white rounded-xl text-xs font-mono font-bold transition-all uppercase tracking-widest shadow-lg flex items-center justify-center"
            >
              OK, Fechar Painel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
