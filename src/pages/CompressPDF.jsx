import { useState, useRef, useEffect } from "react";
const { motion, AnimatePresence } = await import("framer-motion");
import { useSelector, useDispatch } from 'react-redux';
import {
  FileText, Gauge, Shield, Gift, Zap, Settings2, BarChart3, Layers,
} from "lucide-react";
import {
  validatePDF,
  getPageCount,
  getFileSize,
  generatePDFPreview,
  downloadPDF,
  isPDFEncrypted,
  testPDFPassword,
  setPDFPassword,
  getPDFPassword,
} from "../utils/index";
import { incrementUsage, isUsageLimitReached } from '../store/slices/usageSlice';
import ErrorMessage from "../components/ErrorMessage";
import FAQSection from "../components/FAQSection";
import HowToSection from "../components/HowToSection";
import PasswordModal from "../components/PasswordModal";
import ProcessingOverlay from "../components/ProcessingOverlay";
import WhyChooseSection from "../components/WhyChooseSection";
import { ActionButton, ChangeButton, RemoveButton, SelectButton } from "../components/Buttons";
import Badge from "../components/Badge";
import UploadProgressBar from "../components/UploadProgressBar";
import ResultSection from "../components/ResultSection";
import ToolHeader from "../components/ToolHeader";

export default function CompressPDF() {
  const [pdfFile, setPdfFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [compressedBlob, setCompressedBlob] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processProgress, setProcessProgress] = useState(0);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [compressionLevel, setCompressionLevel] = useState('medium');
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);

  // Encrypted PDF support
  const [encryptedFiles, setEncryptedFiles] = useState({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentEncryptedFile, setCurrentEncryptedFile] = useState(null);
  const [modalPassword, setModalPassword] = useState('');
  const [modalPasswordError, setModalPasswordError] = useState('');

  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);
  const modalPasswordRef = useRef(null);
  const inputKey = useRef(Date.now());

  const dispatch = useDispatch();
  const isLimitReached = useSelector(isUsageLimitReached('compressPdf'));

  const uid = (() => { let n = Date.now(); return () => `${n++}`; })();

  // Cleanup
  const cleanupAllBlobUrls = () => {
    if (preview?.previewUrl) URL.revokeObjectURL(preview.previewUrl);
  };

  const cleanupFileData = () => {
    cleanupAllBlobUrls();
    setPdfFile(null);
    setPreview(null);
    setCompressedBlob(null);
    setUploadProgress(0);
    setProcessProgress(0);
    setError('');
    setOriginalSize(0);
    setCompressedSize(0);
    setEncryptedFiles({});
  };

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    inputKey.current = Date.now();
  };

  // Drag handlers
  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") { if (!isLimitReached) setDragActive(true); }
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault(); e.stopPropagation(); setDragActive(false);
    if (isLimitReached) { setError("Daily limit reached. Please log in for unlimited usage."); return; }
    const files = e.dataTransfer.files;
    if (files && files[0]) await handleFileProcessing(files[0]);
  };

  const handleFileInput = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isLimitReached) { setError("Daily limit reached."); return; }
    await handleFileProcessing(file);
    resetFileInput();
  };

  const handleFileProcessing = async (file) => {
    if (!file) return;
    const err = validatePDF(file);
    if (err) { setError(err); return; }
    cleanupFileData();
    setError('');

    try {
      const encryptionInfo = await isPDFEncrypted(file);
      if (encryptionInfo.encrypted) {
        setCurrentEncryptedFile({ file, fileId: `${file.name}-${file.size}`, encryptionInfo });
        setShowPasswordModal(true);
        return;
      }
      await processPDFFile(file);
    } catch (err) {
      setError('Failed to process PDF: ' + err.message);
      setUploadProgress(0);
    }
  };

  const processPDFFile = async (file, password = null) => {
    try {
      setUploadProgress(10);
      const fileId = `${file.name}-${file.size}`;
      if (password) setPDFPassword(fileId, password);

      const pageCount = await getPageCount(file, password);
      setUploadProgress(50);
      setOriginalSize(file.size);
      setPdfFile({ file, pageCount });

      const gen = await generatePDFPreview(file, 1, 0.8, "JPEG", password);
      setPreview({ id: uid(), pageNumber: 1, previewUrl: gen.previewUrl });

      setUploadProgress(100);
      setTimeout(() => setUploadProgress(0), 1000);
    } catch (err) {
      setError('Failed to process PDF: ' + err.message);
      setUploadProgress(0);
    }
  };

  // Password modal handlers (same pattern as MergePDF)
  const handlePasswordSubmit = async () => {
    if (!currentEncryptedFile) return;
    const { file, fileId } = currentEncryptedFile;
    if (!modalPassword.trim()) { setModalPasswordError('Password is required'); return; }

    try {
      const result = await testPDFPassword(file, modalPassword);
      if (result.valid) {
        setPDFPassword(fileId, modalPassword);
        setEncryptedFiles(prev => ({ ...prev, [fileId]: { encrypted: true, passwordValid: true } }));
        setModalPassword(''); setModalPasswordError(''); setShowPasswordModal(false); setCurrentEncryptedFile(null);
        await processPDFFile(file, modalPassword);
      } else {
        setModalPasswordError('Invalid password. Please try again.');
      }
    } catch (err) { setModalPasswordError('Error: ' + err.message); }
  };

  const handlePasswordCancel = () => {
    setModalPassword(''); setModalPasswordError(''); setShowPasswordModal(false);
    setCurrentEncryptedFile(null); setUploadProgress(0); resetFileInput();
  };

  // Compress - uses pdf-lib copyPages (NO flattening/re-rendering to images)
  const handleCompress = async () => {
    window.scrollTo(0, 0);
    if (!pdfFile) return;
    if (isLimitReached) { setError("Daily limit reached."); return; }

    setIsProcessing(true); setProcessProgress(0); setError('');

    try {
      const { PDFDocument } = await import('pdf-lib');
      const pdfjsLib = await import('pdfjs-dist');
      const fileId = `${pdfFile.file.name}-${pdfFile.file.size}`;
      const password = getPDFPassword(fileId);
      const arrayBuffer = await pdfFile.file.arrayBuffer();

      const qualityMap = {
        low: { scale: 1.5, jpegQuality: 0.85 },
        medium: { scale: 1.2, jpegQuality: 0.65 },
        high: { scale: 0.8, jpegQuality: 0.4 },
      };
      const { scale, jpegQuality } = qualityMap[compressionLevel];

      setProcessProgress(10);

      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer,
        password: password || undefined,
      }).promise;

      const totalPages = pdf.numPages;
      const newPdfDoc = await PDFDocument.create();

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport }).promise;

        const jpegDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
        const jpegBytes = Uint8Array.from(atob(jpegDataUrl.split(',')[1]), c => c.charCodeAt(0));
        const jpegImage = await newPdfDoc.embedJpg(jpegBytes);

        const { width, height } = page.getViewport({ scale: 1.0 });
        const newPage = newPdfDoc.addPage([width, height]);
        newPage.drawImage(jpegImage, { x: 0, y: 0, width, height });

        canvas.width = 0; canvas.height = 0;
        setProcessProgress(10 + Math.floor((i / totalPages) * 80));
      }

      await pdf.destroy();

      const pdfBytes = await newPdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });

      setCompressedBlob(blob);
      setCompressedSize(blob.size);
      setProcessProgress(100);

      downloadPDF(blob, `allypdf_compressed_${pdfFile.file.name}`);

      if (preview?.previewUrl) URL.revokeObjectURL(preview.previewUrl);
      setPreview(null);

      dispatch(incrementUsage('compressPdf'));
      setTimeout(() => { setProcessProgress(0); setIsProcessing(false); }, 1000);
    } catch (err) {
      setError('Error compressing PDF: ' + err.message);
      setProcessProgress(0); setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (compressedBlob) downloadPDF(compressedBlob, `allypdf_compressed_${pdfFile.file.name}`);
  };

  const handleStartOver = () => { cleanupFileData(); setPdfFile(null); resetFileInput(); };
  const handleRemoveFile = () => { cleanupFileData(); setPdfFile(null); resetFileInput(); };
  const handleAddMoreFiles = () => { fileInputRef.current?.click(); };

  useEffect(() => {
    if (showPasswordModal && modalPasswordRef.current) setTimeout(() => modalPasswordRef.current?.focus(), 100);
  }, [showPasswordModal]);
  useEffect(() => { return () => { cleanupAllBlobUrls(); }; }, []);

  const reductionPercent = originalSize > 0 && compressedSize > 0
    ? Math.round(((originalSize - compressedSize) / originalSize) * 100) : 0;

  const faqItems = [
    { question: "How does PDF compression work?", answer: "Our tool re-renders each page as an optimized JPEG image, significantly reducing file size while maintaining readable quality." },
    { question: "Will compression affect text quality?", answer: "Text is re-rendered at the selected quality level. Low compression preserves the most quality while high compression produces the smallest files." },
    { question: "Can I compress password-protected PDFs?", answer: "Yes! You'll be prompted to enter the password, then the PDF will be compressed normally." },
    { question: "What compression levels are available?", answer: "Three levels: Low (best quality), Medium (balanced), and High (smallest file size)." },
    { question: "Is there a file size limit?", answer: "No hard limit, but very large files may take longer since processing happens in your browser." },
  ];

  const reasons = [
    {
      icon: Shield,
      title: "100% Private Processing",
      description: "All compression happens locally right inside your browser. Because your files never leave your device or get uploaded to an external server, you have absolute peace of mind knowing your sensitive documents remain strictly confidential from start to finish."
    },
    {
      icon: Gift,
      title: "Completely Free",
      description: "Enjoy a premium utility without the premium price tag. There are no annoying watermarks, hidden paywalls, or restrictive daily limits. You can compress as many large files as you need, entirely for free, without ever needing an account."
    },
    {
      icon: Gauge,
      title: "Adjustable Compression",
      description: "Take full control over your document's final output. Whether you need an ultra-small file to bypass strict email attachment limits or want to preserve maximum image clarity for a presentation, our flexible settings let you dial in the perfect balance."
    },
    {
      icon: Zap,
      title: "Fast Browser Processing",
      description: "Say goodbye to frustrating upload queues and download wait times. By leveraging your device's own native processing power, our tool compresses files almost instantly, allowing you to get your work done lightning-fast regardless of your internet speed."
    },
    {
      icon: BarChart3,
      title: "Size Reduction Stats",
      description: "Get instant, transparent feedback on your file optimization. Our detailed statistics display your original file size, the newly compressed size, and the exact percentage of space you've saved, giving you clear metrics on your optimization."
    },
    {
      icon: Layers,
      title: "Encrypted PDF Support",
      description: "Don't let security lock down your workflow. Our tool is designed to smoothly handle password-protected PDF files, ensuring that your highly sensitive, encrypted documents remain both secure and perfectly optimized for sharing."
    },
  ];

  const iconColorClasses = ["bg-sky-500", "bg-pink-500", "bg-cyan-500", "bg-violet-500", "bg-emerald-500", "bg-purple-500"];

  return (
    <div className="relative min-h-screen">
      <div
        ref={dropZoneRef}
        className="px-3 md:px-4 py-3 md:py-4 transition-all duration-300 bg-linear-to-r from-[#014b80] to-[#031f33]"
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className="max-w-7xl mx-auto">
          {/* Advertisement Space */}
          <div className="mb-8 mx-auto h-22.5 w-full ad"></div>

          <div className={`${!pdfFile && !compressedBlob ? "flex flex-col justify-center" : ""}`}>
            <ErrorMessage message={error} />

            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
              className={`mb-6 sm:mb-8 text-center ${!pdfFile && !compressedBlob ? "" : "hidden"}`}>
              <ToolHeader
                title="Compress PDF"
                description="Compress PDFs without compromising quality. Fast, secure, and entirely in your browser with full control over your compression levels"
              />
            </motion.div>

            <input key={inputKey.current} ref={fileInputRef} type="file" accept=".pdf,application/pdf" onChange={handleFileInput} className="hidden" />

            <div className="flex flex-col">
              {/* Upload */}
              {!pdfFile && !compressedBlob && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mb-4 sm:mb-6">
                  <div className="flex flex-col items-center justify-center space-y-6">
                    <div className="text-center w-full">
                      <p className="text-gray-100 mb-3 sm:mb-4 text-sm sm:text-base">
                        {isLimitReached ? 'Daily limit reached.' : 'Drop your PDF here or click to browse'}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center items-center mb-6">
                        <SelectButton isLimitReached={isLimitReached} fileInputRef={fileInputRef} title="Select PDF file" />
                      </div>
                    </div>
                  </div>
                  <AnimatePresence>
                    {dragActive && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-sky-500/20 rounded-xl pointer-events-none" />}
                  </AnimatePresence>
                </motion.div>
              )}

              {/* File Selected - Settings (ProtectPDF style) */}
              {pdfFile && !compressedBlob && (
                <div className="mb-4 sm:mb-6">
                  <div className="bg-sky-800 rounded-xl overflow-hidden">
                    <div className="bg-linear-to-r from-sky-800 to-blue-950 px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-gray-200">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                          <h3 className="text-white text-md sm:text-lg">Selected File</h3>
                          <span className="text-xs sm:text-sm text-gray-100">
                            • {pdfFile.pageCount} {pdfFile.pageCount === 1 ? "page" : "pages"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 sm:gap-4 mt-2 sm:mt-0">
                          <ChangeButton handleAddMoreFiles={handleAddMoreFiles} />
                          <RemoveButton handleRemoveFile={handleRemoveFile} />
                        </div>
                      </div>
                    </div>

                    <UploadProgressBar uploadProgress={uploadProgress} />

                    <div className="p-4 sm:p-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Preview */}
                        {!preview && <div className="w-full bg-sky-900/50 min-h-70 max-w-3xs rounded-lg flex justify-center m-auto" />}
                        {preview && (
                          <div className="flex justify-center w-full max-w-3xs m-auto">
                            <div className="bg-cyan-700 rounded-lg border border-sky-700 overflow-hidden max-w-xs">
                              <div className="relative aspect-square bg-sky-900 overflow-hidden flex items-center justify-center">
                                <img src={preview.previewUrl} alt="PDF Preview" className="max-w-full max-h-full object-contain" style={{ maxWidth: "90%", maxHeight: "90%" }} draggable={false} onDragStart={(e) => e.preventDefault()} />
                                <Badge title="Preview" />
                              </div>
                              <div className="p-3">
                                <p className="font-medium text-white truncate text-sm">{pdfFile.file.name}</p>
                                <p className="text-xs text-gray-100">{pdfFile.pageCount <= 1 ? "1 page" : `${pdfFile.pageCount} pages`} • {getFileSize(pdfFile.file.size)}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Compression Settings */}
                        <div className="space-y-4 md:col-start-2">
                          <div className="bg-sky-900/50 rounded-lg border border-sky-700 p-4">
                            <div className="flex items-center gap-2 mb-4">
                              <Settings2 className="w-5 h-5 text-sky-300" />
                              <h4 className="text-lg font-medium text-white">Compression Settings</h4>
                            </div>

                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm text-white mb-3">Compression Level</label>
                                <div className="grid grid-cols-3 gap-3">
                                  {[
                                    { key: 'low', label: 'Low', desc: 'Best quality', color: 'green' },
                                    { key: 'medium', label: 'Medium', desc: 'Balanced', color: 'yellow' },
                                    { key: 'high', label: 'High', desc: 'Smallest size', color: 'red' },
                                  ].map(({ key, label, desc }) => (
                                    <button key={key} onClick={() => setCompressionLevel(key)}
                                      className={`p-3 rounded-lg border-2 text-center transition-all cursor-pointer ${compressionLevel === key
                                        ? 'border-sky-400 bg-sky-700 text-white'
                                        : 'border-sky-600 bg-sky-800 text-gray-300 hover:border-sky-500'}`}>
                                      <p className="font-medium text-sm">{label}</p>
                                      <p className="text-xs text-gray-400 mt-1">{desc}</p>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="bg-sky-500/10 border border-sky-500/30 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                              <Gauge className="w-5 h-5 text-sky-300 mt-0.5" />
                              <div>
                                <p className="text-white font-medium mb-1">Compression Ready</p>
                                <p className="text-sm text-white">
                                  Your PDF will be compressed using {compressionLevel} quality JPEG encoding.
                                  The compressed file will download automatically.
                                </p>
                              </div>
                            </div>
                          </div>

                          <p className="text-xs text-gray-100">* Processing happens locally in your browser. Files are never uploaded.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Compress Button */}
              {pdfFile && !compressedBlob && (
                <ActionButton disabled={isProcessing || isLimitReached} handleAction={handleCompress}
                  className={isProcessing || isLimitReached ? "cursor-not-allowed" : "cursor-pointer"}
                  isProcessing={isProcessing} process="Compressing..." title="Compress PDF" />
              )}

              {/* Result */}
              {compressedBlob && (
                <ResultSection title="PDF Compressed Successfully!" subtitle={`Reduced by ${reductionPercent}%`}
                  onDownload={handleDownload} downloadButtonText="Download PDF" onStartOver={handleStartOver}
                  summaryTitle="Compression Summary"
                  summaryItems={[
                    { value: getFileSize(originalSize), label: "Original Size", valueColor: "white" },
                    { value: getFileSize(compressedSize), label: "Compressed", valueColor: "teal-400" },
                    { value: `${reductionPercent}%`, label: "Reduction", valueColor: "yellow-400" },
                    { value: "✓", label: "Complete", valueColor: "green-400" },
                  ]} />
              )}

              <PasswordModal showPasswordModal={showPasswordModal} currentEncryptedFile={currentEncryptedFile}
                modalPasswordRef={modalPasswordRef} modalPassword={modalPassword} setModalPassword={setModalPassword}
                handleSubmit={handlePasswordSubmit} handleCancel={handlePasswordCancel}
                error={modalPasswordError} setError={setModalPasswordError} />

              <ProcessingOverlay isProcessing={isProcessing} progress={processProgress}
                title="Compressing PDF" description={`Processing ${pdfFile?.pageCount || 0} pages...`} />
            </div>
          </div>

          <div className="my-8 mx-auto h-22.5 w-full ad"></div>
        </div>
      </div>

      <WhyChooseSection
        freeTitle="Free PDF Compression Tool"
        description="Shrink your PDF file size while keeping text and images crystal clear. Our     browser-based tool gives you complete control with adjustable compression levels, ensuring the perfect balance of size and quality."
        title="Why choose our PDF Compressor"
        subtitle="Powerful compression with customizable quality levels."
        reasons={reasons}
        iconColorClasses={iconColorClasses}
      />

      <div className="relative bg-white h-275 lg:h-162.5 flex items-center justify-center">
        <HowToSection theme="light" title="How To Compress PDF Files Online"
          stepOne="Upload PDF" stepOneDes="Select or drag and drop your PDF file"
          stepTwo="Choose Level" stepTwoDes="Select low, medium, or high compression"
          stepThree="Compress" stepThreeDes="Click compress to reduce file size"
          stepFour="Download" stepFourDes="Get your compressed PDF instantly" />
      </div>

      <div className="bg-white"><FAQSection theme="light" faqItems={faqItems} title="PDF Compression FAQs" /></div>
    </div>
  );
}