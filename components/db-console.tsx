"use client";

import React, { useState, useEffect } from "react";
import { LocalVehicleDB, DB_SCHEMAS, AppSettings, Driver, TripLog } from "../lib/db-client";
import { Database, Terminal, FileSpreadsheet, RefreshCw, Layers, CheckCircle2, Sliders, Smartphone, Moon, Sun, Volume2, VolumeX, Eye } from "lucide-react";

interface DbConsoleProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onRefreshAllData: () => void;
}

export default function DbConsole({ settings, onUpdateSettings, onRefreshAllData }: DbConsoleProps) {
  const [selectedTable, setSelectedTable] = useState<keyof typeof DB_SCHEMAS>("t_configuracoes");
  const [sqlQuery, setSqlQuery] = useState("SELECT * FROM t_configuracoes;");
  const [queryResult, setQueryResult] = useState<{ success: boolean; data?: any[]; columns?: string[]; error?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"visual" | "sql">("visual");

  // Parâmetros Bluetooth Simulados (derivados das configurações do banco de dados na renderização)
  const baseDevices = [
    { name: "iPhone de Leandro", signal: 92 },
    { name: "S24 do Professor", signal: 85 },
    { name: "SmartWatch GTS-Fit", signal: 70 },
    { name: "VW OBD2 Dongle", signal: 98 }
  ];

  const btDevices = baseDevices.map(dev => ({
    ...dev,
    paired: settings.bluetoothConectado && settings.dispositivoPareado === dev.name
  }));

  const [btScanText, setBtScanText] = useState<string | null>(null);

  const baseStatusText = settings.bluetoothConectado && settings.dispositivoPareado !== "Nenhum"
    ? `Conectado ao dispositivo: ${settings.dispositivoPareado}`
    : "Bluetooth ativado. Nenhum dispositivo pareado.";

  const btStatusText = btScanText || baseStatusText;

  const [isScanning, setIsScanning] = useState(false);

  // Lista de cores predefinidas GTS
  const colorPresets = [
    { label: "GTS Sport Vermelho", value: "#ff003c" },
    { label: "Azul Performance", value: "#0066ff" },
    { label: "Verde Eco", value: "#00cc66" },
    { label: "Roxo Ambient Line", value: "#bd00ff" },
    { label: "Laranja Turbo", value: "#ff6600" },
    { label: "Amarelo Copa", value: "#ffd300" }
  ];

  // Carregar dados de acordo com a tabela selecionada no visualizador
  const getTableData = () => {
    if (selectedTable === "t_configuracoes") {
      return [settings];
    } else if (selectedTable === "t_motoristas") {
      return LocalVehicleDB.getDrivers();
    } else if (selectedTable === "t_viagens_logs") {
      return LocalVehicleDB.getTripLogs();
    }
    return [];
  };

  const handleRunQuery = () => {
    const res = LocalVehicleDB.executeSimulatedQuery(sqlQuery);
    setQueryResult(res);
  };

  const resetAllDb = () => {
    if (window.confirm("Deseja realmente redefinir o banco de dados para os valores padrão acadêmicos?")) {
      LocalVehicleDB.clearDatabase();
      const loaded = LocalVehicleDB.getAppSettings();
      onUpdateSettings(loaded);
      onRefreshAllData();
      alert("Banco de dados SQLite simulado redefinido com sucesso com dados padrão!");
      // Atualizar query ativa
      setSqlQuery(`SELECT * FROM ${selectedTable};`);
      setQueryResult(null);
    }
  };

  const handlePairDevice = (deviceName: string) => {
    setIsScanning(true);
    setBtScanText(`Solicitando sincronização pareada com ${deviceName}...`);
    setTimeout(() => {
      setIsScanning(false);
      const isCurrentlyPaired = settings.dispositivoPareado === deviceName;

      if (isCurrentlyPaired) {
        // Desconectar dispositivo
        const updated: AppSettings = {
          ...settings,
          bluetoothConectado: false,
          dispositivoPareado: "Nenhum"
        };
        LocalVehicleDB.saveAppSettings(updated);
        onUpdateSettings(updated);
        setBtScanText("Dispositivo desconectado.");
      } else {
        // Conectar dispositivo
        const updated: AppSettings = {
          ...settings,
          bluetoothConectado: true,
          dispositivoPareado: deviceName
        };
        LocalVehicleDB.saveAppSettings(updated);
        onUpdateSettings(updated);
        setBtScanText(`Pareamento completo! Configuração gravada em 't_configuracoes'.`);
      }

      // Limpar texto temporário após 2.5 segundos para mostrar o estado padrão
      setTimeout(() => {
        setBtScanText(null);
      }, 2500);
    }, 1200);
  };

  // Modificar configurações básicas
  const toggleNightMode = () => {
    const updated = { ...settings, modoNoturno: !settings.modoNoturno };
    LocalVehicleDB.saveAppSettings(updated);
    onUpdateSettings(updated);
  };

  const toggleSound = () => {
    const updated = { ...settings, somAtivado: !settings.somAtivado };
    LocalVehicleDB.saveAppSettings(updated);
    onUpdateSettings(updated);
  };

  const toggleUnit = () => {
    const updated: AppSettings = {
      ...settings,
      unidadePressao: settings.unidadePressao === "PSI" ? "BAR" : "PSI"
    };
    LocalVehicleDB.saveAppSettings(updated);
    onUpdateSettings(updated);
  };

  const changeColor = (hex: string) => {
    const updated = { ...settings, corAmbiente: hex };
    LocalVehicleDB.saveAppSettings(updated);
    onUpdateSettings(updated);
  };

  const tableFields = DB_SCHEMAS[selectedTable].colunas;
  const currentTableRows = getTableData();

  return (
    <div id="settings-db-root" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Coluna Esquerda: Personalizações de Hardware & Bluetooth */}
      <div className="lg:col-span-5 space-y-6">
        {/* Card de Configuração de Aparência e Som */}
        <div id="card-pref-aparencia" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
          {/* Decorative subtle header background line with user custom color */}
          <div 
            className="absolute top-0 left-0 right-0 h-1 transition-colors duration-500" 
            style={{ backgroundColor: settings.corAmbiente }}
          />

          <div className="flex items-center gap-3 mb-4">
            <Sliders className="w-5 h-5 text-gray-400" />
            <h4 className="font-display font-medium text-lg text-white">Preferências do Sistema</h4>
          </div>

          <div className="space-y-4">
            {/* Escolha de Cor GTS */}
            <div>
              <label className="block text-xs font-mono text-gray-400 mb-2">
                COR AMBIENTE ATIVA (VALOR ARMAZENADO NO DB)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {colorPresets.map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => changeColor(preset.value)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-mono transition-all text-left ${
                      settings.corAmbiente === preset.value
                        ? "bg-gray-800 text-white border-white/40 font-bold"
                        : "bg-black/40 text-gray-400 border-transparent hover:border-gray-700"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: preset.value }}
                    />
                    <span className="truncate">{preset.label.split(" ")[0]}</span>
                  </button>
                ))}
              </div>
              
              {/* Custom Color Selector */}
              <div className="mt-3 flex items-center gap-2 bg-black/40 p-2 rounded-lg border border-gray-800">
                <input
                  type="color"
                  value={settings.corAmbiente}
                  onChange={(e) => changeColor(e.target.value)}
                  className="w-10 h-7 rounded border-none bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-gray-300">
                  Paleta Manual Hex: <strong className="text-white uppercase">{settings.corAmbiente}</strong>
                </span>
              </div>
            </div>

            {/* Toggles Rápidos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                onClick={toggleNightMode}
                className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  settings.modoNoturno
                    ? "bg-black/50 border-gray-800 text-white"
                    : "bg-white text-gray-900 border-gray-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  {settings.modoNoturno ? <Moon className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-600" />}
                  <span className="text-xs font-medium font-mono">Modo Noturno</span>
                </div>
                <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${settings.modoNoturno ? "bg-red-500" : "bg-gray-300"}`}>
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform ${settings.modoNoturno ? "translate-x-4" : "translate-x-0"}`} />
                </div>
              </button>

              <button
                onClick={toggleSound}
                className="flex items-center justify-between p-3 rounded-xl border bg-black/50 border-gray-800 text-white transition-all"
              >
                <div className="flex items-center gap-2">
                  {settings.somAtivado ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-gray-500" />}
                  <span className="text-xs font-medium font-mono">Efeitos Sonoros</span>
                </div>
                <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${settings.somAtivado ? "bg-red-500" : "bg-gray-800"}`}>
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform ${settings.somAtivado ? "translate-x-4" : "translate-x-0"}`} />
                </div>
              </button>

              <button
                onClick={toggleUnit}
                className="flex items-center justify-between p-3 rounded-xl border bg-black/50 border-gray-800 text-white transition-all col-span-1 sm:col-span-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 font-mono">UNIDADE DE PRESSÃO ATIVA:</span>
                  <span className="text-xs font-bold text-white font-mono bg-red-950/40 px-2 py-0.5 rounded border border-red-900">{settings.unidadePressao}</span>
                </div>
                <span className="text-[10px] text-gray-400 font-mono hover:text-white">ALTERAR PARA {settings.unidadePressao === "PSI" ? "BAR" : "PSI"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card de Simulação de Bluetooth */}
        <div id="card-pref-bluetooth" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-gray-400" />
              <h4 className="font-display font-medium text-lg text-white">Multimídia Bluetooth (Simulação)</h4>
            </div>
            <span className={`w-2 h-2 rounded-full ${settings.bluetoothConectado ? "bg-emerald-500 animate-pulse" : "bg-gray-600"}`} />
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-gray-800 mb-4">
            <p className="text-xs font-mono text-gray-300">
              <span className="text-gray-500">Status: </span>
              {btStatusText}
            </p>
          </div>

          <p className="text-xs text-gray-400 mb-3 font-mono uppercase">DISPOSITIVOS COMPATÍVEIS PRÓXIMOS (DURANTE A LAP):</p>
          <div className="space-y-2">
            {btDevices.map((dev) => {
              const isCompPaired = settings.dispositivoPareado === dev.name;
              return (
                <div key={dev.name} className="flex items-center justify-between p-2.5 bg-black/30 rounded-lg border border-gray-800 hover:border-gray-700 transition-all text-xs">
                  <div>
                    <p className="font-medium text-white">{dev.name}</p>
                    <p className="text-[10px] text-gray-500 font-mono">Potência do sinal: {dev.signal}%</p>
                  </div>
                  <button
                    disabled={isScanning}
                    onClick={() => handlePairDevice(dev.name)}
                    className={`px-3 py-1.5 rounded-lg font-mono text-[10px] font-bold transition-all ${
                      isCompPaired
                        ? "bg-red-950 text-red-400 border border-red-900 hover:bg-red-900 hover:text-white"
                        : "bg-gray-800 text-gray-300 border border-gray-700 hover:bg-white hover:text-black"
                    }`}
                  >
                    {isCompPaired ? "DESPAREAR" : "CONECTAR"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Coluna Direita: Console SQL e Banco de Dados Acadêmico */}
      <div className="lg:col-span-7 flex flex-col space-y-6">
        <div id="card-academic-database" className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex-1 flex flex-col min-h-[450px]">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5 border-b border-gray-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-500/10 p-2 rounded-xl text-red-500">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display font-medium text-lg text-white">Banco de Dados Relacional</h4>
                <p className="text-xs text-gray-400 font-mono">Simulador de tabelas e persistência acadêmica</p>
              </div>
            </div>

            {/* Seletor de visualização */}
            <div className="flex bg-black p-1 rounded-lg border border-gray-800 w-full sm:w-auto">
              <button
                onClick={() => setActiveTab("visual")}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                  activeTab === "visual" ? "bg-gray-800 text-white font-bold" : "text-gray-400 hover:text-white"
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Modo Visual</span>
              </button>
              <button
                onClick={() => setActiveTab("sql")}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                  activeTab === "sql" ? "bg-gray-800 text-white font-bold" : "text-gray-400 hover:text-white"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Console SQL</span>
              </button>
            </div>
          </div>

          {/* Abas */}
          {activeTab === "visual" ? (
            <div className="space-y-4 flex-1 flex flex-col">
              {/* Seletor de tabelas */}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(DB_SCHEMAS) as Array<keyof typeof DB_SCHEMAS>).map((tbl) => (
                  <button
                    key={tbl}
                    onClick={() => {
                      setSelectedTable(tbl);
                      setSqlQuery(`SELECT * FROM ${tbl};`);
                      setQueryResult(null);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
                      selectedTable === tbl
                        ? "bg-red-500/10 border-red-500/40 text-red-400 font-bold"
                        : "bg-black/50 border-gray-800 text-gray-400 hover:text-white"
                    }`}
                  >
                    {tbl} ({getTableData().length})
                  </button>
                ))}
                
                <button
                  onClick={resetAllDb}
                  className="ml-auto px-3 py-2 rounded-lg text-xs font-mono bg-amber-950/30 border border-amber-900/50 text-amber-400 hover:bg-amber-900 hover:text-white transition-all flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Configurações Originais DB</span>
                </button>
              </div>

              {/* Descrição da Tabela selecionada */}
              <div className="bg-black/30 p-3 rounded-xl border border-gray-800/80 text-xs text-gray-300 font-mono">
                <span className="text-gray-500 font-bold">DESCRIÇÃO TBL: </span>
                {DB_SCHEMAS[selectedTable].descricao}
              </div>

              {/* Grid de Estrutura Fields */}
              <div className="bg-black/40 p-4 rounded-xl border border-gray-800">
                <h5 className="text-[11px] font-mono text-gray-400 mb-2.5 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-red-500" />
                  Estrutura Física (Dicionário de Dados)
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {tableFields.map((col) => (
                    <div key={col.nome} className="bg-gray-900/50 p-2 rounded-lg border border-gray-800/60 font-mono text-[11px]">
                      <p className="font-bold text-red-400">{col.nome}</p>
                      <p className="text-[10px] text-gray-500 uppercase">{col.tipo}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dados da Tabela */}
              <div className="flex-1 overflow-auto max-h-[250px] border border-gray-800 rounded-xl bg-black">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-900 text-gray-400 border-b border-gray-800 text-[10px]">
                      {tableFields.map((col) => (
                        <th key={col.nome} className="p-2.5 font-bold uppercase">{col.nome}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {currentTableRows.map((row: any, rIdx) => (
                      <tr key={row.id || rIdx} className="border-b border-gray-800/50 hover:bg-gray-950 transition-colors text-gray-300">
                        {tableFields.map((col) => {
                          const val = row[col.nome as keyof typeof row];
                          let rendered = String(val);
                          if (typeof val === "boolean") {
                            rendered = val ? "1 (true)" : "0 (false)";
                          } else if (val === null || val === undefined) {
                            rendered = "NULL";
                          }
                          return (
                            <td key={col.nome} className="p-2.5 font-mono max-w-[150px] truncate text-gray-300">
                              {rendered}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="bg-black p-3.5 rounded-xl border border-gray-800">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs text-gray-400 font-mono tracking-wider">
                    CONSOLE SQL INTERATIVO (REATIVIDADE DE COMPILADOR)
                  </label>
                  <span className="text-[10px] font-mono text-gray-500 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                    Sintaxe SQLite
                  </span>
                </div>
                
                <div className="relative">
                  <textarea
                    value={sqlQuery}
                    onChange={(e) => setSqlQuery(e.target.value)}
                    placeholder="Digite seu comando SELECT para consultar as tabelas..."
                    rows={3}
                    className="w-full bg-slate-950 rounded-lg p-3 text-gray-200 font-mono text-xs border border-gray-800 focus:border-red-500 focus:ring-1 focus:ring-red-500/30 outline-none"
                  />
                </div>

                <div className="flex items-center justify-between mt-2.5">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSqlQuery("SELECT * FROM t_motoristas;")}
                      className="px-2 py-1 bg-black rounded text-[10px] font-mono text-gray-400 hover:text-white border border-gray-800"
                    >
                      SELECT Drivers
                    </button>
                    <button
                      onClick={() => setSqlQuery("SELECT * FROM t_viagens_logs WHERE modoConducao = 'Sport GTS';")}
                      className="px-2 py-1 bg-black rounded text-[10px] font-mono text-gray-400 hover:text-white border border-gray-800"
                    >
                      SELECT Sport Loops
                    </button>
                  </div>
                  <button
                    onClick={handleRunQuery}
                    className="px-4 py-2 rounded-lg bg-red-650 hover:bg-red-550 text-white font-mono text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Executar Query [F5]</span>
                  </button>
                </div>
              </div>

              {/* Resultado SQL */}
              <div className="flex-1 bg-black/60 rounded-xl border border-gray-800 p-4 font-mono text-xs min-h-[180px] flex flex-col">
                <p className="text-[11px] text-gray-500 font-bold mb-2 uppercase tracking-wide flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-red-500" />
                  Output do Interpretador SQL
                </p>

                {queryResult ? (
                  queryResult.success ? (
                    queryResult.data && queryResult.data.length > 0 ? (
                      <div className="overflow-auto flex-1 max-h-[180px]">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-gray-900/60 text-gray-400 border-b border-gray-800">
                              {queryResult.columns?.map((c) => (
                                <th key={c} className="p-2 font-bold uppercase">{c}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {queryResult.data.map((row, rIdx) => (
                              <tr key={rIdx} className="border-b border-gray-800/30 hover:bg-gray-950">
                                {queryResult.columns?.map((c) => {
                                  let val = row[c];
                                  if (typeof val === "boolean") {
                                    val = val ? "1" : "0";
                                  }
                                  return (
                                    <td key={c} className="p-2 max-w-[150px] truncate text-gray-300">
                                      {val !== undefined ? String(val) : "NULL"}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="text-[10px] text-emerald-400 mt-2">
                          {queryResult.data.length} registro(s) retornado(s) com sucesso.
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-amber-400">
                        <p className="text-center">Query executada com sucesso.</p>
                        <p className="text-gray-500 text-[11px] mt-1 text-center">Nenhuma linha correspondeu aos critérios do filtro WHERE.</p>
                      </div>
                    )
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-red-400 text-center gap-1 p-4 bg-red-950/20 rounded-lg border border-red-900/30">
                      <p className="font-bold">ERRO SQLITE:</p>
                      <p className="text-gray-300 text-[11px] max-w-sm">{queryResult.error}</p>
                    </div>
                  )
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-center text-xs">
                    <Database className="w-6 h-6 mb-2 text-gray-700 animate-pulse" />
                    <p>Aguardando comando SQL...</p>
                    <p className="text-[10px] text-gray-600 mt-1 max-w-xs">Insira uma consulta e clique em &quot;Executar Query&quot; para testar filtros lógicos no banco de dados.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
