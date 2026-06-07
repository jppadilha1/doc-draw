"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { resizeToJpegBase64, fileNameFromDoc } from "./utils";
import { CopyIcon, CheckIcon, DownloadIcon } from "./icons";

const PICKER_BTN =
  "inline-flex items-center gap-2 rounded-lg bg-[#211d18] px-4 py-2.5 text-sm font-medium text-[#fdf6e3] shadow-[0_3px_0_0_#b8a981] transition hover:bg-black active:translate-y-[2px] active:shadow-[0_1px_0_0_#b8a981]";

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
  const [dragging, setDragging] = useState(false);

  function acceptFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Envie um arquivo de imagem.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDocumentation(null);
    setError(null);
  }

  function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite reselecionar o mesmo arquivo
    if (file) acceptFile(file);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) acceptFile(file);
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
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: "#fffdf3" });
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
    <main className="min-h-screen flex flex-col items-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-2xl flex flex-col items-center gap-8 sm:gap-10">
        {/* Cabeçalho */}
        <header className="text-center">
          <img
            src="/icon.svg"
            alt="Doc Draw logo"
            className="mx-auto mb-4 h-16 w-16 rounded-full border-4 border-[#e2786e]/40 bg-white p-1 shadow-[0_10px_24px_-10px_rgba(90,70,30,0.5)]"
          />
          <h1 className="font-display text-5xl sm:text-6xl leading-none text-[#211d18]">
            Doc Draw
          </h1>
          <svg
            className="mx-auto mt-1 text-[#e2786e]"
            width="190"
            height="12"
            viewBox="0 0 190 12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 8C40 2 80 12 118 5s52-3 70 2"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          <p className="mt-3 text-base sm:text-lg italic text-[#6f6555]">
            Do rabisco à documentação técnica.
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

        {/* Folha de caderno: área de upload / arrastar */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`sheet w-full px-6 py-8 sm:px-10 sm:py-10 ${
            dragging ? "is-dragging" : ""
          }`}
        >
          <div className="flex flex-col items-center gap-4 pl-6 text-center">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className={PICKER_BTN}
              >
                Enviar arquivo
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className={PICKER_BTN}
              >
                Tirar foto
              </button>
            </div>
          </div>
        </div>

        {/* Pré-visualização + ação principal */}
        {previewUrl && (
          <div className="flex flex-col items-center gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Pré-visualização"
              className="max-h-60 rotate-[-1.5deg] rounded-md border-4 border-white bg-white object-contain shadow-[0_10px_24px_-10px_rgba(90,70,30,0.5)]"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#211d18] px-7 py-3 text-base font-semibold text-[#fdf6e3] shadow-[0_4px_0_0_#b8a981] transition hover:bg-black active:translate-y-[2px] active:shadow-[0_1px_0_0_#b8a981] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0"
              >
                {loading && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#fdf6e3]/40 border-t-[#fdf6e3]" />
                )}
                {loading ? "Documentando..." : "Gerar documentação"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#6f6555] underline-offset-4 hover:text-[#211d18] hover:underline disabled:opacity-60"
              >
                Limpar
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="w-full rounded-lg border border-[#e2786e]/40 bg-[#fbe3df] px-4 py-3 text-center text-sm text-[#9a3a30]">
            {error}
          </p>
        )}

        {/* Resultado: folha de documento com margem vermelha */}
        {documentation && (
          <div className="paper-card w-full overflow-hidden">
            <div className="flex items-center justify-end gap-1.5 border-b border-[#eaddbf] px-3 py-2">
              <button
                type="button"
                onClick={handleCopy}
                title="Copiar markdown"
                aria-label="Copiar documentação"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6f6555] transition hover:bg-[#f0e6c8] hover:text-[#211d18]"
              >
                {copied ? <CheckIcon /> : <CopyIcon />}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                title="Baixar PDF"
                aria-label="Baixar documentação em PDF"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6f6555] transition hover:bg-[#f0e6c8] hover:text-[#211d18]"
              >
                <DownloadIcon />
              </button>
            </div>
            <div
              ref={markdownRef}
              className="markdown-body py-7 pr-6 pl-12 sm:py-9 sm:pr-10 sm:pl-16"
            >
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
