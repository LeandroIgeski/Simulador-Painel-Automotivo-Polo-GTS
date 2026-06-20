"use client";

import React, { useState, useEffect } from "react";
import { LocalVehicleDB, Driver, TripLog, AppSettings } from "../lib/db-client";
import { User, ClipboardList, PenTool, Flame, Droplets, Trash2, Gauge, Save, Compass, Milestone, CheckCircle2, History } from "lucide-react";

interface VehicleDataProps {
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
  onSelectDriver: (driver: Driver) => void;
  onRefreshAllData: () => void;
}

export default function VehicleData({
  settings,
  currentStats,
  onUpdateStats,
  activeDriver,
  onSelectDriver,
  onRefreshAllData
}: VehicleDataProps) {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [tripLogs, setTripLogs] = useState<TripLog[]>([]);

  // Campos para Formulário de Cadastro de Motorista
  const [nome, setNome] = useState("");
  const [cnh, setCnh] = useState("");
  const [idade, setIdade] = useState(25);
  const [categoria, setCategoria] = useState("B");
  const [perfil, setPerfil] = useState("Normal");
  const [msgSucesso, setMsgSucesso] = useState("");

  const refreshData = () => {
    const loadedDrivers = LocalVehicleDB.getDrivers();
    const loadedLogs = LocalVehicleDB.getTripLogs();
    setDrivers(loadedDrivers);
    setTripLogs(loadedLogs);
  };

  // Carregar dados e logs sobrepostos assincronamente ao montar o componente
  useEffect(() => {
    const timer = setTimeout(() => {
      refreshData();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleRegisterDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome || !cnh) {
      alert("Por favor, preencha o nome e a CNH.");
      return;
    }

    const newDriver: Driver = {
      id: "mot_" + Date.now().toString().slice(-6),
      nome,
      cnh,
      idade: Number(idade),
      categoria,
      perfil
    };

    LocalVehicleDB.saveDriver(newDriver);
    refreshData();
    onSelectDriver(newDriver);
    onRefreshAllData();

    // Resetar campos
    setNome("");
    setCnh("");
    setIdade(25);
    setCategoria("B");
    setPerfil("Normal");

    setMsgSucesso(`Motorista ${newDriver.nome} registrado no banco e selecionado com sucesso!`);
    setTimeout(() => setMsgSucesso(""), 4000);
  };

  const handleDeleteDriver = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (drivers.length <= 1) {
      alert("Deve haver pelo menos um motorista cadastrado no sistema!");
      return;
    }
    if (activeDriver.id === id) {
      alert("Não é possível remover o motorista selecionado ativamente. Escolha outro motorista primeiro.");
      return;
    }

    if (window.confirm("Deseja deletar este motorista do banco de dados local?")) {
      LocalVehicleDB.deleteDriver(id);
      refreshData();
      onRefreshAllData();
    }
  };

  // Ajustar telemetria estática de simulação pelo usuário
  const handleUpdateSlider = (field: string, val: number | string) => {
    onUpdateStats({
      ...currentStats,
      [field]: val
    });
  };

  return (
    <div id="vehicle-data-root" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Coluna Esquerda: Cadastro e Configurações de Sensores */}
      <div className="lg:col-span-7 space-y-6">
        {/* Bloco 1: Cadastro/Entrada de Dados do Motorista */}
        <div id="card-cad-driver" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg relative">
          <div 
            className="absolute top-0 left-0 right-0 h-1 transition-colors duration-500" 
            style={{ backgroundColor: settings.corAmbiente }}
          />

          <div className="flex items-center gap-3 mb-4">
            <User className="w-5 h-5 text-gray-400" />
            <h4 className="font-display font-medium text-lg text-white">Cadastro de Motoristas (Acadêmico)</h4>
          </div>

          {msgSucesso && (
            <div className="bg-emerald-950/40 border border-emerald-900 text-emerald-400 text-xs p-3 rounded-lg mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msgSucesso}</span>
            </div>
          )}

          <form onSubmit={handleRegisterDriver} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-gray-400 mb-1">NOME COMPLETO</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Leandro Igeski"
                className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-150 outline-none focus:border-red-500/60 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-gray-400 mb-1">NÚMERO DA CNH</label>
              <input
                type="text"
                value={cnh}
                onChange={(e) => setCnh(e.target.value)}
                placeholder="Ex: 123456789-A"
                className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-150 outline-none focus:border-red-500/60 font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1">IDADE</label>
                <input
                  type="number"
                  value={idade}
                  onChange={(e) => setIdade(Number(e.target.value))}
                  min={18}
                  max={99}
                  className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-150 outline-none focus:border-red-500/60 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-mono text-gray-400 mb-1">CAT. CNH</label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-150 outline-none focus:border-red-500/60 font-mono"
                >
                  <option value="B">B (Carro)</option>
                  <option value="C">C (Carga)</option>
                  <option value="D">D (Passageiro)</option>
                  <option value="AD">AD (Múltipla)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-gray-400 mb-1">PERFIL DE CONDUÇÃO</label>
              <select
                value={perfil}
                onChange={(e) => setPerfil(e.target.value)}
                className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-150 outline-none focus:border-red-500/60 font-mono"
              >
                <option value="Normal">Normal (Equilibrado)</option>
                <option value="Esportivo">Esportivo (Sport GTS)</option>
                <option value="Econômico">Econômico (Combustível Inteligente)</option>
              </select>
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="submit"
                className="w-full bg-red-650 hover:bg-red-550 text-white py-2 px-4 rounded-lg font-mono text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>GRAVAR NOVO MOTORISTA NO BANCO LOCAL</span>
              </button>
            </div>
          </form>
        </div>

        {/* Gerenciamento de Sensores e Simulações (Sliders) */}
        <div id="card-sensors-db" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="w-5 h-5 text-gray-400" />
            <h4 className="font-display font-medium text-lg text-white">Calibração de Sensores do Veículo</h4>
          </div>

          <div className="space-y-4">
            {/* Combustível - Tipo */}
            <div className="grid grid-cols-2 gap-4 bg-black/30 p-3 rounded-xl border border-gray-800">
              <div>
                <label className="block text-xs font-mono text-gray-450 mb-1.5 uppercase">TIPO DE COMBUSTÍVEL</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdateSlider("fuelType", "Gasolina")}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                      currentStats.fuelType === "Gasolina"
                        ? "bg-amber-950/40 border-amber-900 text-amber-400"
                        : "bg-black/40 border-transparent text-gray-500 hover:text-white"
                    }`}
                  >
                    GASOLINA
                  </button>
                  <button
                    onClick={() => handleUpdateSlider("fuelType", "Etanol")}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold transition-all border ${
                      currentStats.fuelType === "Etanol"
                        ? "bg-emerald-950/40 border-emerald-950 text-emerald-400"
                        : "bg-black/40 border-transparent text-gray-500 hover:text-white"
                    }`}
                  >
                    ETANOL
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-gray-450 mb-1.5 uppercase">NÍVEL: {currentStats.fuel}%</label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={currentStats.fuel}
                  onChange={(e) => handleUpdateSlider("fuel", Number(e.target.value))}
                  className="w-full accent-red-500 bg-black cursor-pointer rounded-lg h-2"
                />
              </div>
            </div>

            {/* Demais Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Odômetro */}
              <div className="bg-black/35 p-3 rounded-xl border border-gray-800/80">
                <div className="flex justify-between items-center mb-1 text-xs font-mono">
                  <span className="text-gray-400">ODÔMETRO INICIAL</span>
                  <span className="text-white font-bold">{currentStats.odometer} KM</span>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={80000}
                  step={500}
                  value={currentStats.odometer}
                  onChange={(e) => handleUpdateSlider("odometer", Number(e.target.value))}
                  className="w-full accent-red-500 bg-black cursor-pointer rounded-lg h-1.5"
                />
              </div>

              {/* Pressão de Pneus */}
              <div className="bg-black/35 p-3 rounded-xl border border-gray-800/80">
                <div className="flex justify-between items-center mb-1 text-xs font-mono">
                  <span className="text-gray-400">PRESSÃO DOS PNEUS</span>
                  <span className={`font-bold ${currentStats.tirePressure < 28 ? "text-red-500 animate-pulse" : "text-emerald-400"}`}>
                    {currentStats.tirePressure} {settings.unidadePressao}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={45}
                  step={1}
                  value={currentStats.tirePressure}
                  onChange={(e) => handleUpdateSlider("tirePressure", Number(e.target.value))}
                  className="w-full accent-red-500 bg-black cursor-pointer rounded-lg h-1.5"
                />
              </div>
            </div>

            <div className="bg-black/20 p-2.5 rounded-lg border border-gray-800 text-[11px] text-gray-400 font-mono text-center">
              Ajuste os valores dos sensores e mude para a aba <strong className="text-white">Painel Ativo</strong> para vivenciar as notificações do painel do Polo GTS em tempo real.
            </div>
          </div>
        </div>
      </div>

      {/* Coluna Direita: Seleção de Motoristas & Relatório de Viagens */}
      <div className="lg:col-span-5 space-y-6">
        {/* Seleção de Motoristas Registrados */}
        <div id="card-drivers-list" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <h4 className="font-display font-medium text-white text-base mb-3.5 uppercase tracking-wider flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 text-red-500" />
            Condutores Ativos no Banco Local
          </h4>

          <div className="space-y-2 max-h-[160px] overflow-auto">
            {drivers.map((drv) => {
              const isSelected = activeDriver.id === drv.id;
              return (
                <div
                  key={drv.id}
                  onClick={() => {
                    onSelectDriver(drv);
                    onRefreshAllData();
                  }}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? "bg-red-500/10 border-red-500/40"
                      : "bg-black/30 border-gray-800 hover:border-gray-700"
                  }`}
                >
                  <div className="text-xs">
                    <p className="font-bold text-white flex items-center gap-1">
                      {drv.nome}
                      {isSelected && <span className="text-[9px] bg-red-650 px-1.5 py-0.5 rounded text-white font-mono uppercase scale-90">Em Condução</span>}
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono">CNH: {drv.cnh} | Estilo: {drv.perfil}</p>
                  </div>

                  <button
                    onClick={(e) => handleDeleteDriver(drv.id, e)}
                    className="p-1 px-1.5 bg-black hover:bg-red-950 text-gray-500 hover:text-red-500 rounded border border-gray-800/80 transition-all shrink-0"
                    title="Excluir do DB"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Histórico / Relatório de Viagem Consolidada */}
        <div id="trip-historic-logs" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex-1">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-display font-medium text-white text-base uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-4 h-4 text-red-500" />
              Relatórios de Telemetria (t_viagens_logs)
            </h4>
          </div>

          <div className="space-y-2 max-h-[220px] overflow-auto">
            {tripLogs.length === 0 ? (
              <p className="text-center text-xs text-gray-500 py-6 font-mono">Nenhum percurso salvo no banco. Conclua uma viagem no simulador do painel!</p>
            ) : (
              tripLogs.map((log) => (
                <div key={log.id} className="p-3 bg-black/40 rounded-xl border border-gray-800 text-xs font-mono">
                  <div className="flex justify-between items-center border-b border-gray-800 pb-1.5 mb-1.5">
                    <span className="font-bold text-red-400">{log.driverNome}</span>
                    <span className="text-[10px] text-gray-500">{log.data.split(" ")[0]}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-y-1 text-[11px] text-gray-300">
                    <p className="flex justify-between pr-2 border-r border-gray-800/40">
                      <span>Distância:</span>
                      <strong className="text-white">{log.distanciaKm} km</strong>
                    </p>
                    <p className="flex justify-between pl-2">
                      <span>Duração:</span>
                      <strong className="text-white">{Math.floor(log.tempoSeg / 60)}m {log.tempoSeg % 60}s</strong>
                    </p>
                    <p className="flex justify-between pr-2 border-r border-gray-800/40">
                      <span>Vel. Média:</span>
                      <strong className="text-white">{log.velocidadeMedia} km/h</strong>
                    </p>
                    <p className="flex justify-between pl-2">
                      <span>Consumo:</span>
                      <strong className="text-white">{log.consumoMedio} km/l</strong>
                    </p>
                  </div>
                  
                  <div className="mt-1.5 pt-1.5 border-t border-gray-800/40 text-[10px] text-gray-500 flex justify-between">
                    <span>Modo: {log.modoConducao}</span>
                    <span>Max: {log.velocidadeMaxima} km/h</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
