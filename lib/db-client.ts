/**
 * Banco de Dados Local Simulado (SQLite/WebSQL/LocalStorage Proxy)
 * Criado exclusivamente para o trabalho acadêmico sobre sistemas embarcados
 * e painéis digitais do Volkswagen Polo GTS.
 */

export interface Driver {
  id: string;
  nome: string;
  cnh: string;
  idade: number;
  categoria: string;
  perfil: string; // Ex: "Esportivo", "Econômico", "Normal"
}

export interface AppSettings {
  id: string;
  corAmbiente: string; // Hex color
  modoNoturno: boolean;
  somAtivado: boolean;
  unidadePressao: "PSI" | "BAR";
  bluetoothConectado: boolean;
  dispositivoPareado: string;
}

export interface TripLog {
  id: string;
  driverId: string;
  driverNome: string;
  data: string;
  distanciaKm: number;
  tempoSeg: number;
  velocidadeMaxima: number;
  velocidadeMedia: number;
  consumoMedio: number; // Km/L
  modoConducao: string;
}

// Schemas das tabelas para visualização do console SQL acadêmico
export const DB_SCHEMAS = {
  t_motoristas: {
    nome: "t_motoristas",
    colunas: [
      { nome: "id", tipo: "TEXT PRIMARY KEY" },
      { nome: "nome", tipo: "TEXT NOT NULL" },
      { nome: "cnh", tipo: "TEXT NOT NULL UNIQUE" },
      { nome: "idade", tipo: "INTEGER" },
      { nome: "categoria", tipo: "TEXT" },
      { nome: "perfil", tipo: "TEXT" }
    ],
    descricao: "Contém as informações de cadastro e perfil dos motoristas autorizados do veículo."
  },
  t_configuracoes: {
    nome: "t_configuracoes",
    colunas: [
      { nome: "id", tipo: "TEXT PRIMARY KEY" },
      { nome: "corAmbiente", tipo: "TEXT" },
      { nome: "modoNoturno", tipo: "INTEGER (0 ou 1)" },
      { nome: "somAtivado", tipo: "INTEGER" },
      { nome: "unidadePressao", tipo: "TEXT" },
      { nome: "bluetoothConectado", tipo: "INTEGER" },
      { nome: "dispositivoPareado", tipo: "TEXT" }
    ],
    descricao: "Armazena a personalização de cores gts, som, modo noturno e preferências do usuário."
  },
  t_viagens_logs: {
    nome: "t_viagens_logs",
    colunas: [
      { nome: "id", tipo: "TEXT PRIMARY KEY" },
      { nome: "driverId", tipo: "TEXT REFERENCES t_motoristas(id)" },
      { nome: "driverNome", tipo: "TEXT" },
      { nome: "data", tipo: "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" },
      { nome: "distanciaKm", tipo: "REAL" },
      { nome: "tempoSeg", tipo: "INTEGER" },
      { nome: "velocidadeMaxima", tipo: "REAL" },
      { nome: "velocidadeMedia", tipo: "REAL" },
      { nome: "consumoMedio", tipo: "REAL" },
      { nome: "modoConducao", tipo: "TEXT" }
    ],
    descricao: "Registra a telemetria agregada das viagens concluídas no painel ativo."
  }
};

// Dados padrão iniciais (Seed Data)
const DEFAULT_DRIVERS: Driver[] = [
  { id: "mot_001", nome: "Leandro Igeski", cnh: "837492048-A", idade: 22, categoria: "B", perfil: "Esportivo" },
  { id: "mot_002", nome: "Professor Orientador", cnh: "119283742-AD", idade: 45, categoria: "AD", perfil: "Econômico" }
];

const DEFAULT_SETTINGS: AppSettings = {
  id: "cfg_gts",
  corAmbiente: "#ff003c", // Polo GTS Red padrão
  modoNoturno: true,
  somAtivado: true,
  unidadePressao: "PSI",
  bluetoothConectado: false,
  dispositivoPareado: "Nenhum"
};

const DEFAULT_TRIP_LOGS: TripLog[] = [
  {
    id: "viag_001",
    driverId: "mot_001",
    driverNome: "Leandro Igeski",
    data: "2026-06-19 14:32:10",
    distanciaKm: 18.5,
    tempoSeg: 980,
    velocidadeMaxima: 142,
    velocidadeMedia: 67.9,
    consumoMedio: 12.4,
    modoConducao: "Sport GTS"
  },
  {
    id: "viag_002",
    driverId: "mot_002",
    driverNome: "Professor Orientador",
    data: "2026-06-20 09:15:00",
    distanciaKm: 8.2,
    tempoSeg: 650,
    velocidadeMaxima: 75,
    velocidadeMedia: 45.4,
    consumoMedio: 16.8,
    modoConducao: "Eco"
  }
];

export class LocalVehicleDB {
  private static isClient(): boolean {
    return typeof window !== "undefined";
  }

  static getDrivers(): Driver[] {
    if (!this.isClient()) return DEFAULT_DRIVERS;
    const data = localStorage.getItem("t_motoristas");
    if (!data) {
      localStorage.setItem("t_motoristas", JSON.stringify(DEFAULT_DRIVERS));
      return DEFAULT_DRIVERS;
    }
    return JSON.parse(data);
  }

  static saveDriver(driver: Driver): void {
    if (!this.isClient()) return;
    const drivers = this.getDrivers();
    const existingIndex = drivers.findIndex(d => d.id === driver.id);
    if (existingIndex >= 0) {
      drivers[existingIndex] = driver;
    } else {
      drivers.push(driver);
    }
    localStorage.setItem("t_motoristas", JSON.stringify(drivers));
  }

  static deleteDriver(id: string): void {
    if (!this.isClient()) return;
    const drivers = this.getDrivers();
    const filtered = drivers.filter(d => d.id !== id);
    localStorage.setItem("t_motoristas", JSON.stringify(filtered));
  }

  static getAppSettings(): AppSettings {
    if (!this.isClient()) return DEFAULT_SETTINGS;
    const data = localStorage.getItem("t_configuracoes");
    if (!data) {
      localStorage.setItem("t_configuracoes", JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return JSON.parse(data);
  }

  static saveAppSettings(settings: AppSettings): void {
    if (!this.isClient()) return;
    localStorage.setItem("t_configuracoes", JSON.stringify(settings));
  }

  static getTripLogs(): TripLog[] {
    if (!this.isClient()) return DEFAULT_TRIP_LOGS;
    const data = localStorage.getItem("t_viagens_logs");
    if (!data) {
      localStorage.setItem("t_viagens_logs", JSON.stringify(DEFAULT_TRIP_LOGS));
      return DEFAULT_TRIP_LOGS;
    }
    return JSON.parse(data);
  }

  static addTripLog(log: TripLog): void {
    if (!this.isClient()) return;
    const logs = this.getTripLogs();
    logs.unshift(log); // Coloca a mais recente primeiro
    localStorage.setItem("t_viagens_logs", JSON.stringify(logs));
  }

  static clearDatabase(): void {
    if (!this.isClient()) return;
    localStorage.setItem("t_motoristas", JSON.stringify(DEFAULT_DRIVERS));
    localStorage.setItem("t_configuracoes", JSON.stringify(DEFAULT_SETTINGS));
    localStorage.setItem("t_viagens_logs", JSON.stringify(DEFAULT_TRIP_LOGS));
  }

  /**
   * Executa uma consulta SQL em texto simulada para fins pedagógicos acadêmicos.
   * Suporta SELECT de tabelas e simula respostas com formato de tabela SQL.
   */
  static executeSimulatedQuery(queryText: string): { success: boolean; data?: any[]; columns?: string[]; error?: string } {
    const cleanQuery = queryText.trim().toLowerCase();
    
    try {
      if (cleanQuery.startsWith("select")) {
        let tableName = "";
        if (cleanQuery.includes("from t_motoristas")) {
          tableName = "t_motoristas";
        } else if (cleanQuery.includes("from t_configuracoes")) {
          tableName = "t_configuracoes";
        } else if (cleanQuery.includes("from t_viagens_logs")) {
          tableName = "t_viagens_logs";
        } else {
          return {
            success: false,
            error: "Tabela não encontrada. Use 't_motoristas', 't_configuracoes' ou 't_viagens_logs'."
          };
        }

        let rawRows: any[] = [];
        if (tableName === "t_motoristas") {
          rawRows = this.getDrivers();
        } else if (tableName === "t_configuracoes") {
          rawRows = [this.getAppSettings()];
        } else if (tableName === "t_viagens_logs") {
          rawRows = this.getTripLogs();
        }

        // Filtro básico WHERE se contiver algum motorista específico para demonstrar capacidade
        let queryRows = [...rawRows];
        if (cleanQuery.includes("where")) {
          const parts = cleanQuery.split("where");
          const condition = parts[1].trim();
          if (condition.includes("id")) {
            const matchesId = condition.match(/['"](.*?)['"]/);
            if (matchesId && matchesId[1]) {
              const filterId = matchesId[1];
              queryRows = queryRows.filter(r => r.id.toLowerCase() === filterId.toLowerCase());
            }
          } else if (condition.includes("perfil")) {
            const matchesPerfil = condition.match(/['"](.*?)['"]/);
            if (matchesPerfil && matchesPerfil[1]) {
              const filterPerfil = matchesPerfil[1];
              queryRows = queryRows.filter(r => (r.perfil || "").toLowerCase() === filterPerfil.toLowerCase());
            }
          }
        }

        // Colunas
        const columns = Object.keys(queryRows[0] || {});
        return {
          success: true,
          data: queryRows,
          columns
        };
      } else if (cleanQuery.startsWith("update") || cleanQuery.startsWith("insert") || cleanQuery.startsWith("delete")) {
        return {
          success: true,
          error: "Modificação efetuada por meio das interfaces do aplicativo com persistência local reativa! No console execute comandos SELECT para ler dados das tabelas."
        };
      } else {
        return {
          success: false,
          error: "Sintaxe SQL não suportada na simulação acadêmica. Experimente: 'SELECT * FROM t_motoristas;' ou 'SELECT * FROM t_viagens_logs WHERE perfil = \"Esportivo\";'"
        };
      }
    } catch (e: any) {
      return {
        success: false,
        error: "Erro de parsing SQL: " + e.message
      };
    }
  }
}
