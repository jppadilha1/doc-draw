"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { resizeToJpegBase64, fileNameFromDoc } from "./utils";
import { CopyIcon, CheckIcon, DownloadIcon } from "./icons";

export default function Home() {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const markdownRef = useRef<HTMLDivElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [documentation, setDocumentation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite reselecionar o mesmo arquivo
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDocumentation(null);
    setError(null);
  }

  async function handleGenerate() {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    setDocumentation(null);
    try {
      const { base64, contentType } = await resizeToJpegBase64(selectedFile);
      const resp = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, contentType }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erro ao gerar a documentação");
      setDocumentation(data.documentation ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setDocumentation(null);
    setError(null);
  }

  async function handleCopy() {
    if (!documentation) return;
    await navigator.clipboard.writeText(documentation);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleDownloadPdf() {
    const node = markdownRef.current;
    if (!node || !documentation) return;
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas-pro"),
      import("jspdf"),
    ]);
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const pdf = new jsPDF("p", "pt", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;
    pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    pdf.save(`${fileNameFromDoc(documentation)}.pdf`);
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-start px-4 py-10">
      <div className="w-full max-w-2xl flex flex-col items-center gap-6">
        <header className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Doc Draw</h1>
          <p className="mt-1 text-sm text-gray-500">
            Envie um rabisco ou esboço e receba a documentação técnica.
          </p>
        </header>

        {/* Inputs ocultos: upload e câmera (capture aciona a câmera no celular) */}
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          onChange={onFileSelected}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFileSelected}
          className="hidden"
        />

        {/* Controles centralizados */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Enviar arquivo
          </button>
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Tirar foto
          </button>
        </div>

        {previewUrl && (
          <div className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Pré-visualização"
              className="max-h-56 rounded-lg border border-gray-200 object-contain shadow-sm"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {loading ? "Gerando..." : "Gerar documentação"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-60"
              >
                Limpar
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="w-full rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
            {error}
          </p>
        )}

        {/* Resultado: retângulo arredondado com a documentação */}
        {documentation && (
          <div className="w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-end gap-2 border-b border-gray-100 px-3 py-2">
              <button
                type="button"
                onClick={handleCopy}
                title="Copiar markdown"
                aria-label="Copiar documentação"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                title="Baixar PDF"
                aria-label="Baixar documentação em PDF"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800"
              >
                <DownloadIcon />
              </button>
            </div>
            <div ref={markdownRef} className="markdown-body px-6 py-6 sm:px-8">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {documentation}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
