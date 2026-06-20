"use client";

import React, { useState, useEffect } from "react";
import Cockpit from "@/components/cockpit";
import VehicleData from "@/components/vehicle-data";
import DbConsole from "@/components/db-console";
import { LocalVehicleDB, Driver, AppSettings } from "@/lib/db-client";
import { Gauge, ClipboardList, Database, Landmark, Heart, Eye, Smartphone, Cpu, Settings, BookOpen } from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"cockpit" | "data" | "db">("cockpit");
  
  // Estados Globais sincronizados com o Banco de Dados Local via inicializadores seguros para SSR
  const [settings, setSettings] = useState<AppSettings>({
    id: "cfg_gts",
    corAmbiente: "#ff003c",
    modoNoturno: true,
    somAtivado: true,
    unidadePressao: "PSI",
    bluetoothConectado: false,
    dispositivoPareado: "Nenhum"
  });

  const [activeDriver, setActiveDriver] = useState<Driver>({
    id: "mot_001",
    nome: "Leandro Igeski",
    cnh: "837492048-A",
    idade: 22,
    categoria: "B",
    perfil: "Esportivo"
  });

  // Telemetria ativa (sensível a acelerações continuadas)
  const [currentStats, setCurrentStats] = useState({
    speed: 0,
    rpm: 800,
    gear: 1,
    temperature: 90,
    fuel: 85,
    fuelType: "Gasolina" as "Gasolina" | "Etanol",
    tirePressure: 32,
    odometer: 12450
  });

  const loadAllDataFromDb = () => {
    // Recarregar em sincronia com operações de botões
    const loadedSettings = LocalVehicleDB.getAppSettings();
    setSettings(loadedSettings);

    const drivers = LocalVehicleDB.getDrivers();
    if (drivers.length > 0) {
      const foundActive = drivers.find(d => d.id === activeDriver.id) || drivers[0];
      setActiveDriver(foundActive);
    }
  };

  // Carregar dados e configurações do banco local ao inicializar a página para evitar hydration mismatch
  useEffect(() => {
    const timer = setTimeout(() => {
      const loadedSettings = LocalVehicleDB.getAppSettings();
      setSettings(loadedSettings);

      const drivers = LocalVehicleDB.getDrivers();
      if (drivers.length > 0) {
        setActiveDriver(prev => {
          const foundActive = drivers.find(d => d.id === prev.id) || drivers[0];
          return foundActive;
        });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleUpdateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
  };

  const handleSelectDriver = (driver: Driver) => {
    setActiveDriver(driver);
  };

  return (
    <main className="min-h-screen pb-16 bg-black text-gray-100 selection:bg-red-650 selection:text-white">
      {/* Barra de Status superior sobreposta (Academic Header) */}
      <div className="bg-red-950/20 border-b border-red-900/30 px-6 py-2">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
            <span className="text-gray-400">TRABALHO ACADÊMICO:</span>
            <strong className="text-[#ff003c]">SISTEMAS EMBARCADOS VW POLO GTS</strong>
          </div>
          <div className="flex items-center gap-4 text-gray-500">
            <span className="flex items-center gap-1"><Cpu className="w-3.5 h-3.5" /> Google AI Studio + Next.js</span>
            <span className="hidden md:inline">|</span>
            <span className="hidden md:block">Persistência Relacional: LocalStorage Proxy</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Banner de Boas-Vindas Acadêmico */}
        <div className="bg-gray-950 border border-gray-900 rounded-2xl p-5 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          {/* Subtle Ambient line highlighting user preferred color */}
          <div 
            className="absolute left-0 top-0 bottom-0 w-1 md:w-1.5 transition-colors duration-500" 
            style={{ backgroundColor: settings.corAmbiente }}
          />

          <div className="space-y-1">
            <h1 className="font-display font-black text-2xl tracking-tight text-white flex items-center gap-2.5">
              Instrument Cluster <span className="text-xs bg-red-650 px-2 py-0.5 rounded text-white font-mono font-bold tracking-widest uppercase">GTS active</span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 font-mono">
              Simulador do Painel Digital Volkswagen Polo GTS de Alto Desempenho com Assistente Inteligente AI de viagem.
            </p>
          </div>

          {/* Guia do Professor Orientador */}
          <div className="bg-gray-900/60 p-3.5 rounded-xl border border-gray-800 flex items-start gap-3 max-w-sm shrink-0">
            <BookOpen className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
            <div className="text-[11px] font-mono leading-relaxed text-gray-300">
              <strong className="text-white">Para o Professor:</strong> Este projeto engloba um banco de dados com 3 tabelas relacionais em persistência duradoura, 3 interfaces dinâmicas completas e consultador generativo Google Gemini.
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO DE INTERFACES - 3 TELAS DO TRABALHO ACADÊMICO */}
        <div id="school-navigation" className="grid grid-cols-3 gap-2.5 border-b border-gray-900 pb-5 mb-8">
          {/* Tela 1: Cockpit Ativo */}
          <button
            onClick={() => setActiveTab("cockpit")}
            className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border font-mono transition-all text-center group relative ${
              activeTab === "cockpit"
                ? "bg-red-500/10 border-red-500/50 text-white font-bold"
                : "bg-gray-900/40 border-gray-850 text-gray-400 hover:text-white"
            }`}
          >
            <Gauge className="w-5 h-5 mb-1.5 transition-transform group-hover:scale-110" style={{ color: activeTab === "cockpit" ? settings.corAmbiente : undefined }} />
            <span className="text-[10px] sm:text-xs">1. PAINEL INSTRUMENTOS</span>
            <span className="hidden sm:inline text-[8px] text-gray-500 uppercase mt-0.5 font-normal">Active Cockpit</span>
          </button>

          {/* Tela 2: Sensores & Cadastro */}
          <button
            onClick={() => setActiveTab("data")}
            className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border font-mono transition-all text-center group relative ${
              activeTab === "data"
                ? "bg-red-500/10 border-red-500/50 text-white font-bold"
                : "bg-gray-900/40 border-gray-850 text-gray-400 hover:text-white"
            }`}
          >
            <ClipboardList className="w-5 h-5 mb-1.5 transition-transform group-hover:scale-110" style={{ color: activeTab === "data" ? settings.corAmbiente : undefined }} />
            <span className="text-[10px] sm:text-xs">2. ENTRADA DE SISTEMA</span>
            <span className="hidden sm:inline text-[8px] text-gray-500 uppercase mt-0.5 font-normal">Drivers & Sensors</span>
          </button>

          {/* Tela 3: Banco de Dados SQL */}
          <button
            onClick={() => setActiveTab("db")}
            className={`flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border font-mono transition-all text-center group relative ${
              activeTab === "db"
                ? "bg-red-500/10 border-red-500/50 text-white font-bold"
                : "bg-gray-900/40 border-gray-850 text-gray-400 hover:text-white"
            }`}
          >
            <Database className="w-5 h-5 mb-1.5 transition-transform group-hover:scale-110" style={{ color: activeTab === "db" ? settings.corAmbiente : undefined }} />
            <span className="text-[10px] sm:text-xs">3. BANCO DE DADOS SQL</span>
            <span className="hidden sm:inline text-[8px] text-gray-500 uppercase mt-0.5 font-normal">Schemas & Settings</span>
          </button>
        </div>

        {/* CONTAINER DINÂMICO DE VIEW - CARREGA A INTERFACE SELECIONADA */}
        <div id="active-interface-view" className="bg-transparent">
          {activeTab === "cockpit" && (
            <Cockpit
              settings={settings}
              currentStats={currentStats}
              onUpdateStats={setCurrentStats}
              activeDriver={activeDriver}
              onRefreshAllData={loadAllDataFromDb}
            />
          )}

          {activeTab === "data" && (
            <VehicleData
              settings={settings}
              currentStats={currentStats}
              onUpdateStats={setCurrentStats}
              activeDriver={activeDriver}
              onSelectDriver={handleSelectDriver}
              onRefreshAllData={loadAllDataFromDb}
            />
          )}

          {activeTab === "db" && (
            <DbConsole
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onRefreshAllData={loadAllDataFromDb}
            />
          )}
        </div>

        {/* Créditos de Equipe Acadêmica */}
        <div className="border-t border-gray-900 mt-12 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-mono text-gray-400">
          <p className="flex items-center gap-1">Desenvolvido por <strong className="text-white">Leandro Igeski</strong> para Trabalho de Sistemas Embarcados</p>
          <div className="flex items-center gap-4 text-gray-500">
            <span>Repositório: GitHub Integrado</span>
            <span>Estilo: VW GTS Active Info Display</span>
          </div>
        </div>
      </div>
    </main>
  );
}
