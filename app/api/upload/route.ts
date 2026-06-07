import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// Proxy: recebe a imagem do navegador e repassa para a Lambda (API Gateway),
// mantendo a API_KEY no servidor em vez de expor no cliente.
export async function POST(req: NextRequest) {
  const endpoint = process.env.API_ENDPOINT;
  const apiKey = process.env.API_KEY;

  if (!endpoint || !apiKey) {
    return NextResponse.json(
      { error: "Servidor sem API_ENDPOINT ou API_KEY configurados" },
      { status: 500 }
    );
  }

  let payload: { imageBase64?: string; contentType?: string };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const { imageBase64, contentType } = payload;
  if (!imageBase64 || !contentType) {
    return NextResponse.json(
      { error: "imageBase64 e contentType obrigatórios" },
      { status: 400 }
    );
  }

  try {
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({ imageBase64, contentType }),
    });

    const text = await resp.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: "Resposta inválida do backend", raw: text };
    }
    return NextResponse.json(data, { status: resp.status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao chamar o backend" },
      { status: 502 }
    );
  }
}
