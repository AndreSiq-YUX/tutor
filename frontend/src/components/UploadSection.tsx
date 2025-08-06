// Componente: UploadSection
// Parte do Sprint 3: Frontend Evoluído
// Requisitos: 5.1, 5.2, 5.3

import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle, X, Plus } from 'lucide-react';
import { supabase } from '../services/api';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Configurar o worker do pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface UploadFile {
  file: File;
  id: string;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
  result?: any;
  preview?: string;
  metadata?: {
    wordCount?: number;
    estimatedChunks?: number;
    language?: string;
    readabilityScore?: number;
    fileHash?: string;
  };
}

interface UploadSectionProps {
  onUploadComplete: () => void;
}

const UploadSection: React.FC<UploadSectionProps> = ({ onUploadComplete }) => {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [formData, setFormData] = useState({
    content_type: 'cartilha',
    competencia: '',
    tags: [] as string[],
    newTag: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tipos de arquivo aceitos
  const acceptedTypes = [
    'text/plain',
    'text/markdown',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];

  const maxFileSize = 10 * 1024 * 1024; // 10MB

  // Validar arquivo
  const validateFile = (file: File): string | undefined => {
    if (!acceptedTypes.includes(file.type)) {
      return 'Tipo de arquivo não suportado. Use TXT, MD, PDF ou DOCX.';
    }
    
    if (file.size > maxFileSize) {
      return 'Arquivo muito grande. Máximo 10MB permitido.';
    }

    if (file.size < 100) {
      return 'Arquivo muito pequeno. Mínimo 100 bytes.';
    }

    // Validar nome do arquivo
    if (file.name.length > 255) {
      return 'Nome do arquivo muito longo. Máximo 255 caracteres.';
    }

    // Verificar caracteres especiais no nome
    const invalidChars = /[<>:"/\\|?*]/;
    if (invalidChars.test(file.name)) {
      return 'Nome do arquivo contém caracteres inválidos.';
    }
    
    return undefined;
  };

  // Adicionar arquivos
  const addFiles = useCallback(async (newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    const validFiles: UploadFile[] = [];

    // Verificar duplicatas
    const existingNames = files.map(f => f.file.name);

    for (const file of fileArray) {
      // Verificar se arquivo já foi adicionado
      if (existingNames.includes(file.name)) {
        console.warn(`Arquivo ${file.name} já foi adicionado`);
        continue;
      }

      const error = validateFile(file);
      const uploadFile: UploadFile = {
        file,
        id: Math.random().toString(36).substr(2, 9),
        status: error ? 'error' : 'pending',
        progress: 0,
        error
      };

      // Se não há erro, gerar preview e metadados
      if (!error) {
        try {
          const content = await readFileContent(file);
          const preview = content.substring(0, 300) + (content.length > 300 ? '...' : '');
          const wordCount = content.split(/\s+/).filter(word => word.length > 0).length;
          const estimatedChunks = Math.ceil(content.length / 2000); // Estimativa de chunks
          const readabilityScore = calculateReadabilityScore(content);

          uploadFile.preview = preview;
          uploadFile.metadata = {
            wordCount,
            estimatedChunks,
            language: 'pt',
            readabilityScore
          };
        } catch (previewError) {
          console.warn('Erro ao gerar preview:', previewError);
          uploadFile.error = 'Erro ao processar arquivo para preview';
          uploadFile.status = 'error';
        }
      }

      validFiles.push(uploadFile);
    }

    if (validFiles.length === 0 && fileArray.length > 0) {
      alert('Nenhum arquivo novo foi adicionado. Verifique se não há duplicatas.');
      return;
    }

    setFiles(prev => [...prev, ...validFiles]);
  }, [files]);

  // Handlers de drag & drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length > 0) {
      addFiles(droppedFiles);
    }
  }, [addFiles]);

  // Handler de seleção de arquivo
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (selectedFiles && selectedFiles.length > 0) {
      addFiles(selectedFiles);
    }
    // Limpar input para permitir selecionar o mesmo arquivo novamente
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [addFiles]);

  // Remover arquivo
  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  // Adicionar tag
  const addTag = () => {
    const tag = formData.newTag.trim();
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag],
        newTag: ''
      }));
    }
  };

  // Remover tag
  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  // Processar arquivo individual
  const processFile = async (uploadFile: UploadFile): Promise<void> => {
    const { file } = uploadFile;
    
    // Atualizar status para uploading
    setFiles(prev => prev.map(f => 
      f.id === uploadFile.id 
        ? { ...f, status: 'uploading', progress: 10 }
        : f
    ));

    try {
      // Ler conteúdo do arquivo
      const content = await readFileContent(file);
      
      console.log('📄 [FRONTEND] Conteúdo lido:', {
        length: content.length,
        preview: content.substring(0, 100),
        type: typeof content
      });
      
      // Validações de conteúdo
      if (content.trim().length < 50) {
        throw new Error(`Conteúdo muito pequeno. Encontrados ${content.trim().length} caracteres, mínimo 50 caracteres.`);
      }

      if (content.length > 500000) {
        throw new Error('Conteúdo muito grande. Máximo 500.000 caracteres.');
      }

      // Verificar se o conteúdo parece válido
      const wordCount = content.trim().split(/\s+/).filter(word => word.length > 0).length;
      if (wordCount < 10) {
        throw new Error(`Conteúdo insuficiente. Encontradas ${wordCount} palavras, mínimo 10 palavras.`);
      }

      // Atualizar progresso
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, progress: 30 }
          : f
      ));

      // Gerar hash para verificar duplicatas
      const fileHash = await generateFileHash(file);
      
      // Atualizar progresso
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, progress: 50 }
          : f
      ));

      // Enviar para processamento
      console.log('🚀 [FRONTEND] Enviando para upload-minimal:', {
        title: file.name.replace(/\.[^/.]+$/, ''),
        contentLength: content.length,
        content_type: formData.content_type,
        competencia: formData.competencia,
        tags: formData.tags
      });
      
      console.log('🧪 [FRONTEND] Chamando upload-rag-async...');
      
      const { data, error } = await supabase.functions.invoke('upload-rag-async', {
        body: {
          title: file.name || "Teste",
          content: content || "Conteúdo de teste",
          content_type: formData.content_type || "cartilha",
          competencia: formData.competencia || undefined,
        }
      });

      console.log('📥 [FRONTEND] Resposta upload-rag-async:', { data, error });
      
      if (error) throw error;

      // Atualizar status para completed (upload assíncrono é imediato)
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { 
              ...f, 
              status: 'completed', 
              progress: 100,
              result: data
            }
          : f
      ));

      // Se houver job de processamento, podemos opcionalmente disparar o processamento em background
      if (data.processing_job_id) {
        try {
          // Disparar processamento em background (não bloqueante para o usuário)
          await supabase.functions.invoke('process-rag-embeddings', {
            body: {
              job_id: data.processing_job_id
            }
          });
          console.log('⚙️ [FRONTEND] Processamento em background iniciado para job:', data.processing_job_id);
        } catch (processError) {
          console.warn('⚠️ [FRONTEND] Erro ao iniciar processamento em background:', processError);
        }
      }

    } catch (error: any) {
      console.error('Erro ao processar arquivo:', error);
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { 
              ...f, 
              status: 'error', 
              progress: 0,
              error: error.message || 'Erro no processamento'
            }
          : f
      ));
    }
  };

  // Idioma fixo como português
  const detectLanguage = (content: string): string => {
    return 'pt';
  };

  // Calcular score de legibilidade (simplificado)
  const calculateReadabilityScore = (content: string): number => {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = content.split(/\s+/).filter(w => w.length > 0);
    const syllables = words.reduce((count, word) => {
      // Estimativa simples de sílabas
      const vowels = word.match(/[aeiouáéíóúâêîôûàèìòùãõ]/gi);
      return count + (vowels ? vowels.length : 1);
    }, 0);

    if (sentences.length === 0 || words.length === 0) return 0;

    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    // Fórmula simplificada baseada no Flesch Reading Ease
    const score = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
    
    // Normalizar para 0-100
    return Math.max(0, Math.min(100, Math.round(score)));
  };

  // Gerar hash do arquivo para detectar duplicatas
  const generateFileHash = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  // Ler conteúdo do arquivo com extração de texto para PDF e DOCX
  const readFileContent = (file: File): Promise<string> => {
    return new Promise(async (resolve, reject) => {
      const reader = new FileReader();

      reader.onerror = () => reject(new Error('Erro ao ler arquivo com FileReader'));

      if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || file.name.endsWith('.docx')) {
        console.log('📄 [EXTRACT] Lendo arquivo DOCX...');
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const result = await mammoth.extractRawText({ arrayBuffer });
            console.log('✅ [EXTRACT] DOCX extraído com sucesso!');
            resolve(result.value);
          } catch (error) {
            console.error('❌ [EXTRACT] Erro ao extrair DOCX:', error);
            reject(new Error('Falha ao extrair texto do DOCX.'));
          }
        };
        reader.readAsArrayBuffer(file);

      } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        console.log('📄 [EXTRACT] Lendo arquivo PDF...');
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let textContent = '';
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const text = await page.getTextContent();
              textContent += text.items.map((s: any) => s.str).join(' ') + '\n';
            }
            console.log('✅ [EXTRACT] PDF extraído com sucesso!');
            resolve(textContent);
          } catch (error) {
            console.error('❌ [EXTRACT] Erro ao extrair PDF:', error);
            reject(new Error('Falha ao extrair texto do PDF.'));
          }
        };
        reader.readAsArrayBuffer(file);

      } else if (file.type === 'text/plain' || file.type === 'text/markdown' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
        console.log('📄 [EXTRACT] Lendo arquivo de texto...');
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsText(file, 'UTF-8');

      } else {
        console.warn(`⚠️ [EXTRACT] Tipo de arquivo não otimizado: ${file.type}. Tentando como texto.`);
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsText(file, 'UTF-8');
      }
    });
  };

  // Processar todos os arquivos pendentes
  const processAllFiles = async () => {
    const pendingFiles = files.filter(f => f.status === 'pending');
    
    // Processar arquivos em paralelo (máximo 3 simultâneos)
    const batchSize = 3;
    for (let i = 0; i < pendingFiles.length; i += batchSize) {
      const batch = pendingFiles.slice(i, i + batchSize);
      await Promise.all(batch.map(processFile));
    }
    
    // Notificar conclusão
    onUploadComplete();
  };

  // Limpar arquivos processados
  const clearProcessedFiles = () => {
    setFiles(prev => prev.filter(f => f.status !== 'completed'));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <FileText className="w-5 h-5 text-gray-400" />;
      case 'uploading': 
      case 'processing': return <Upload className="w-5 h-5 text-blue-500 animate-pulse" />;
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error': return <AlertCircle className="w-5 h-5 text-red-500" />;
      default: return <FileText className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-gray-200';
      case 'uploading': 
      case 'processing': return 'bg-blue-200';
      case 'completed': return 'bg-green-200';
      case 'error': return 'bg-red-200';
      default: return 'bg-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulário de Metadados */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Configurações do Upload
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipo de Conteúdo *
            </label>
            <select
              value={formData.content_type}
              onChange={(e) => setFormData(prev => ({ ...prev, content_type: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="cartilha">Cartilha</option>
              <option value="redacao_modelo">Redação Modelo</option>
              <option value="guia_gramatical">Guia Gramatical</option>
              <option value="repertorio">Repertório</option>
              <option value="exercicio">Exercício</option>
              <option value="exemplo">Exemplo</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Competência (Opcional)
            </label>
            <select
              value={formData.competencia}
              onChange={(e) => setFormData(prev => ({ ...prev, competencia: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Selecione uma competência</option>
              <option value="C1">Competência 1 - Norma Padrão</option>
              <option value="C2">Competência 2 - Compreensão do Tema</option>
              <option value="C3">Competência 3 - Argumentação</option>
              <option value="C4">Competência 4 - Coesão e Coerência</option>
              <option value="C5">Competência 5 - Proposta de Intervenção</option>
              <option value="geral">Geral</option>
            </select>
          </div>
        </div>

        {/* Tags */}
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tags (Opcional)
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {formData.tags.map((tag, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={formData.newTag}
              onChange={(e) => setFormData(prev => ({ ...prev, newTag: e.target.value }))}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              placeholder="Digite uma tag e pressione Enter"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={addTag}
              className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Área de Upload */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Upload de Documentos
        </h3>

        {/* Drag & Drop Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragOver
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-900 mb-2">
            Arraste arquivos aqui ou clique para selecionar
          </p>
          <p className="text-sm text-gray-600 mb-4">
            Suporte para TXT, MD, PDF e DOCX (máximo 10MB cada)
          </p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Selecionar Arquivos
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".txt,.md,.pdf,.docx"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Estatísticas de Upload */}
      {files.length > 0 && (
        <div className="mt-6">
          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  {files.length}
                </div>
                <div className="text-xs text-gray-600">Total</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-yellow-600">
                  {files.filter(f => f.status === 'pending').length}
                </div>
                <div className="text-xs text-gray-600">Pendentes</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {files.filter(f => f.status === 'completed').length}
                </div>
                <div className="text-xs text-gray-600">Concluídos</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600">
                  {files.filter(f => f.status === 'error').length}
                </div>
                <div className="text-xs text-gray-600">Erros</div>
              </div>
            </div>
            
            {/* Barra de progresso geral */}
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Progresso Geral</span>
                <span>
                  {Math.round((files.filter(f => f.status === 'completed').length / files.length) * 100)}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${(files.filter(f => f.status === 'completed').length / files.length) * 100}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Lista de Arquivos */}
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-md font-medium text-gray-900">
              Arquivos Selecionados ({files.length})
            </h4>
            <div className="flex gap-2">
              <button
                onClick={clearProcessedFiles}
                className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
              >
                Limpar Processados
              </button>
              <button
                onClick={processAllFiles}
                disabled={!files.some(f => f.status === 'pending')}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Processar Todos ({files.filter(f => f.status === 'pending').length})
              </button>
            </div>
          </div>

            <div className="space-y-3">
              {files.map((uploadFile) => (
                <div
                  key={uploadFile.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1">
                    {getStatusIcon(uploadFile.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">
                          {uploadFile.file.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {(uploadFile.file.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                      </div>
                      
                      {uploadFile.status === 'error' && uploadFile.error && (
                        <p className="text-xs text-red-600 mt-1">
                          {uploadFile.error}
                        </p>
                      )}
                      
                      {(uploadFile.status === 'uploading' || uploadFile.status === 'processing') && (
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${getStatusColor(uploadFile.status)}`}
                              style={{ width: `${uploadFile.progress}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-600 mt-1">
                            {uploadFile.status === 'uploading' ? 'Enviando...' : 'Processando...'}
                          </p>
                        </div>
                      )}
                      
                      {uploadFile.status === 'completed' && uploadFile.result && (
                        <p className="text-xs text-green-600 mt-1">
                          Processado com sucesso! {uploadFile.result.chunks_created} chunks criados.
                        </p>
                      )}

                      {uploadFile.metadata && (
                        <div className="text-xs text-gray-500 mt-1">
                          <div className="flex gap-4 mb-1">
                            <span>{uploadFile.metadata.wordCount} palavras</span>
                            <span>~{uploadFile.metadata.estimatedChunks} chunks</span>
                            <span>Português</span>
                          </div>
                          {uploadFile.metadata.readabilityScore !== undefined && (
                            <div className="flex items-center gap-2">
                              <span>Legibilidade:</span>
                              <div className="flex items-center gap-1">
                                <div className="w-16 bg-gray-200 rounded-full h-1">
                                  <div
                                    className={`h-1 rounded-full ${
                                      uploadFile.metadata.readabilityScore >= 70 ? 'bg-green-500' :
                                      uploadFile.metadata.readabilityScore >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                    }`}
                                    style={{ width: `${uploadFile.metadata.readabilityScore}%` }}
                                  />
                                </div>
                                <span className={`text-xs ${
                                  uploadFile.metadata.readabilityScore >= 70 ? 'text-green-600' :
                                  uploadFile.metadata.readabilityScore >= 50 ? 'text-yellow-600' : 'text-red-600'
                                }`}>
                                  {uploadFile.metadata.readabilityScore}%
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {uploadFile.preview && uploadFile.status === 'pending' && (
                        <details className="mt-2">
                          <summary className="text-xs text-blue-600 cursor-pointer hover:text-blue-800">
                            Ver preview
                          </summary>
                          <div className="mt-1 p-2 bg-gray-50 rounded text-xs text-gray-700 max-h-20 overflow-y-auto">
                            {uploadFile.preview}
                          </div>
                        </details>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => removeFile(uploadFile.id)}
                    className="ml-3 text-gray-400 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Instruções */}
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <h4 className="text-sm font-medium text-blue-900 mb-2">
          Instruções de Upload
        </h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Arquivos suportados: TXT, MD, PDF, DOCX</li>
          <li>• Tamanho máximo: 10MB por arquivo</li>
          <li>• O conteúdo será automaticamente dividido em chunks para otimizar a busca</li>
          <li>• Embeddings serão gerados usando Jina v4 para busca semântica</li>
          <li>• Documentos processados ficam imediatamente disponíveis para consulta</li>
        </ul>
      </div>
    </div>
  );
};

export default UploadSection;
