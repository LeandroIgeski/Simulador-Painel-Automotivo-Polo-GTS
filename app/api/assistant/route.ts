import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

// Inicialização segura com telemetria obrigatória "User-Agent"
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export async function POST(req: NextRequest) {
  try {
    const { driver, currentStats, driveMode, tripLogs } = await req.json();

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        text: "Simulação de Co-piloto GTS: Opa! Chave de API do Gemini não configurada nesta sessão de testes. Insira-a nas configurações para habilitar o assistente de inteligência em tempo real.",
      });
    }

    const systemInstruction = `Você é o "Co-Piloto Inteligente GTS", assistente de voz embarcado oficial e especialista técnico do painel digital do Volkswagen Polo GTS do Leandro Igeski.
O veículo possui motor turbinado 1.4 TSI de 150 cv e câmbio automático de 6 marchas, com pegada de hatch esportivo.

Instruções fundamentais:
- Responda SEMPRE em português do Brasil, de forma enérgica, animada e esportiva ("vibe gts"), mas mantendo a compostura profissional de um sistema embarcado de ponta.
- Trate o motorista pelo nome fornecido nos dados.
- Forneça feedbacks diretos e divertidos baseados na velocidade atual (km/h), giro do motor (RPM), marcha ativa, combustível ou modo de condução ativa.
- Se o giro do motor estiver muito alto (ex: acima de 5500 RPM na simulação ativa), recomende trocar de marcha no tiptronic se o modo for manual, ou comente sobre o som encorpado esportivo GTS.
- Forneça uma dica inteligente de consumo ou desempenho adequada para o perfil do motorista.
- Seja breve (máximo de 3 parágrafos curtos) para simular uma resposta de áudio/texto visualizada no painel central do carro, sem lero-lero. Use metáforas automotivas nacionais.`;

    const prompt = `Considere o estado de condução atual e o motorista ativo para gerar a avaliação:

DADOS DO MOTORISTA ATIVO:
- Nome: ${driver?.nome || "Leandro Igeski"}
- Idade: ${driver?.idade || 22} anos
- CNH Categoria: ${driver?.categoria || "B"}
- Perfil Preferido: ${driver?.perfil || "Esportivo"}

TELEMETRIA VEICULAR ATIVA:
- Velocidade Atual: ${currentStats?.speed || 0} km/h
- Rotação: ${currentStats?.rpm || 0} RPM
- Marcha: ${currentStats?.gear || "1"}ª marcha
- Temperatura do Motor: ${currentStats?.temperature || 90} °C (ideal é 90°C)
- Nível de Combustível: ${currentStats?.fuel || 100}%
- Tipo de Combustível: ${currentStats?.fuelType || "Gasolina"}
- Pressão dos Pneus: ${currentStats?.tirePressure || 32} PSI
- Modo de Condução Ativo: ${driveMode || "Sport"}

HISTÓRICO DE VIAGENS LOGADAS NO BANCO DE DADOS:
${JSON.stringify(tripLogs || [], null, 2)}

Elabore um relatório de status do veículo em tempo real. Avalie a condução ativa do motorista, dando dicas sobre direção eficiente ou explorando os 150 cv se estiver no modo Sport. Adicione um alerta se as condições simuladas estiverem críticas (ex: combustível < 15%, temperatura > 115°C, pneus baixos < 28 PSI).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.85,
      },
    });

    const resultText = response.text || "Sem resposta do sistema de bordo.";

    return NextResponse.json({ text: resultText });
  } catch (error: any) {
    console.error("Erro no assistente Gemini:", error);
    return NextResponse.json(
      {
        text: `Erro de comunicação do Assistente GTS: ${error.message}. Mas relaxe, mantenha o foco no asfalto!`,
      },
      { status: 500 }
    );
  }
}
