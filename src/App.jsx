import React, { useEffect, useMemo, lazy, Suspense, startTransition } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './store/slices/authSlice';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer'
import SEOHead from './components/SEO/SEOHead';
import { Loader } from 'lucide-react';

const ProgressiveLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <Loader strokeWidth={2} className="relative w-8 h-8 sm:w-12 sm:h-12 text-blue-500 animate-spin" />
    </div>
  </div>
);

// Lazy load components
const Home = lazy(() => import('./components/Home'));
const Login = lazy(() => import('./components/Auth/Login'));
const Signup = lazy(() => import('./components/Auth/Signup'));
const DeviceVerification = lazy(() => import('./components/Auth/DeviceVerification'));
const PrivacyPolicy = lazy(() => import('./components/Legal/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/Legal/TermsOfService'));
const ForgotPassword = lazy(() => import('./components/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./components/Auth/ResetPassword'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Contact = lazy(() => import('./pages/Contact'));
const About = lazy(() => import('./pages/About'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const AdminBlog = lazy(() => import('./pages/AdminBlog'));

import ProtectedRoute from './components/Auth/ProtectedRoute';
import AdminRoute from './components/Auth/AdminRoute';

// Lazy load PDF tools
const MergePDF = lazy(() => import('./pages/MergePDF'));
const SplitPDF = lazy(() => import('./pages/SplitPDF'));
const DeletePages = lazy(() => import('./pages/DeletePages'));
const ExtractPages = lazy(() => import('./pages/ExtractPages'));
const RearrangePages = lazy(() => import('./pages/RearrangePages'));
const ProtectPDF = lazy(() => import('./pages/ProtectPDF'));
const UnlockPDF = lazy(() => import('./pages/UnlockPDF'));
const CompressPDF = lazy(() => import('./pages/CompressPDF'));

// Lazy load converters
const PDFtoPNG = lazy(() => import('./pages/PDFtoPNG'));
const PNGtoPDF = lazy(() => import('./pages/PNGtoPDF'));
const PDFtoJPEG = lazy(() => import('./pages/PDFtoJPEG'));
const JPEGtoPDF = lazy(() => import('./pages/JPEGtoPDF'));
const ImageCompressor = lazy(() => import('./pages/CompressImage'));
const CropPdf = lazy(() => import('./pages/CropPdf'));
const RotatePDF = lazy(() => import('./pages/RotatePDF'));
const ImagetoPDF = lazy(() => import('./pages/ImagetoPDF'));
const ConvertToJPEG = lazy(() => import('./pages/ConvertToJPEG'));
const ConvertToPNG = lazy(() => import('./pages/ConvertToPNG'));
const ConvertToWebP = lazy(() => import('./pages/ConvertToWebP'));
const CropImage = lazy(() => import('./pages/CropImage'));
const RotateImage = lazy(() => import('./pages/RotateImage'));
const ResizeImage = lazy(() => import('./pages/ResizeImage'));
const HtmlToImage = lazy(() => import('./pages/HtmlToImage'));
const HtmlToPdf = lazy(() => import('./pages/HtmlToPdf'));
const ExtractPDFImages = lazy(() => import('./pages/ExtractPDFImages'));
const ExtractPDFText = lazy(() => import('./pages/ExtractPDFText'));

// SEO configuration
const seoConfig = {
  '/': {
    title: 'Allypdf | 100% Private PDF Tools | No Server Uploads',
    description: 'Edit, merge, and convert PDFs directly in your browser. Zero server uploads mean your files stay 100% private. Fast, free, and completely secure.',
    keywords: 'private PDF tools, browser based PDF editor, no upload PDF, merge PDF, convert PDF',
    canonical: 'https://allypdf.com'
  },
  // --- AUTH & LEGAL ---
  '/login': {
    title: 'Login to Allypdf | Access Your Private Workspace',
    description: 'Log in to manage your local conversion settings and access your secure, browser-based PDF toolkit.',
    keywords: 'login, secure PDF tools, Allypdf account',
    canonical: 'https://allypdf.com/login',
    robots: 'noindex, follow'
  },
  '/signup': {
    title: 'Sign Up Free | Secure Your Allypdf Account',
    description: 'Create your free account to track your completely private, browser-based PDF edits and conversions.',
    keywords: 'sign up, private PDF account, register Allypdf',
    canonical: 'https://allypdf.com/signup',
    robots: 'noindex, follow'
  },
  '/verify-device': {
    title: 'Verify Device | Secure Allypdf Access',
    description: 'Enter your verification code to securely access your local, private document workspace on this device.',
    keywords: 'device verification, secure login, Allypdf',
    canonical: 'https://allypdf.com/verify-device',
    robots: 'noindex, nofollow'
  },
  '/privacy': {
    title: 'Privacy Policy | 100% Local Processing | Allypdf',
    description: 'Read how Allypdf guarantees your privacy. Your files are processed locally in your browser and never uploaded to our servers.',
    keywords: 'privacy policy, no data collection, private PDF tools, local processing',
    canonical: 'https://allypdf.com/privacy'
  },
  '/terms': {
    title: 'Terms of Service | Allypdf User Agreement',
    description: 'Review the terms of service for utilizing Allypdf\'s completely private, browser-based document tools.',
    keywords: 'terms of service, user agreement, Allypdf terms',
    canonical: 'https://allypdf.com/terms'
  },
  '/forgot-password': {
    title: 'Reset Password | Recover Allypdf Account',
    description: 'Securely reset your password to regain access to your private, browser-based PDF tools.',
    keywords: 'password recovery, reset password',
    canonical: 'https://allypdf.com/forgot-password',
    robots: 'noindex, follow'
  },
  // --- PDF MANIPULATION ---
  '/merge-pdf': {
    title: 'Merge PDF Locally | No Uploads, 100% Private | Allypdf',
    description: 'Combine PDF files instantly in your browser. Zero server uploads. Your documents never leave your device. Fast, secure, and completely free.',
    keywords: 'merge PDF local, offline PDF merger, combine PDF safely, private PDF merge',
    canonical: 'https://allypdf.com/merge-pdf'
  },
  '/split-pdf': {
    title: 'Split PDF in Browser | 100% Secure & Free | Allypdf',
    description: 'Extract pages from your PDF locally. No server uploads required, ensuring your sensitive documents stay completely private and secure.',
    keywords: 'split PDF local, secure PDF extractor, divide PDF offline, private PDF split',
    canonical: 'https://allypdf.com/split-pdf'
  },
  '/delete-pages': {
    title: 'Delete PDF Pages Locally | Zero Uploads | Allypdf',
    description: 'Remove unwanted pages from your PDF directly in your browser. Fast, 100% free, and completely private with no server processing.',
    keywords: 'delete PDF pages securely, remove PDF pages offline, private PDF editor',
    canonical: 'https://allypdf.com/delete-pages'
  },
  '/extract-pages': {
    title: 'Extract PDF Pages Safely | Browser-Based | Allypdf',
    description: 'Select and extract specific PDF pages locally. Your files are never uploaded to our servers, ensuring absolute data privacy.',
    keywords: 'extract PDF securely, save PDF pages private, offline PDF extractor',
    canonical: 'https://allypdf.com/extract-pages'
  },
  '/rearrange': {
    title: 'Rearrange PDF Pages Locally | 100% Private | Allypdf',
    description: 'Reorder your PDF pages instantly in your browser. Fast drag-and-drop tool with zero server uploads for complete document security.',
    keywords: 'rearrange PDF secure, reorder PDF offline, sort PDF private',
    canonical: 'https://allypdf.com/rearrange'
  },
  '/protect-pdf': {
    title: 'Password Protect PDF | Local Encryption | Allypdf',
    description: 'Encrypt your PDF files directly on your device. We never upload your documents, guaranteeing 100% secure, offline-level password protection.',
    keywords: 'encrypt PDF local, password protect PDF private, secure PDF safely',
    canonical: 'https://allypdf.com/protect-pdf'
  },
  '/unlock-pdf': {
    title: 'Unlock PDF Locally | Remove Passwords Safely | Allypdf',
    description: 'Remove PDF passwords securely in your browser. Zero server processing ensures your unlocked documents remain strictly confidential.',
    keywords: 'unlock PDF private, decrypt PDF offline, remove PDF password secure',
    canonical: 'https://allypdf.com/unlock-pdf'
  },
  '/compress-pdf': {
    title: 'Compress PDF in Browser | 100% Private | Allypdf',
    description: 'Reduce PDF file size locally on your device. Adjust compression levels easily without uploading files, ensuring complete data security.',
    keywords: 'compress PDF secure, local PDF compressor, reduce PDF size private',
    canonical: 'https://allypdf.com/compress-pdf'
  },
  '/rotate-pdf': {
    title: 'Rotate PDF in Browser | Instant & Private | Allypdf',
    description: 'Fix PDF page orientation locally. No wait times, no server uploads. Fast, completely free, and strictly private.',
    keywords: 'rotate PDF secure, fix PDF orientation offline, turn PDF private',
    canonical: 'https://allypdf.com/rotate-pdf'
  },
  '/crop-pdf': {
    title: 'Crop PDF Locally | Trim Margins Securely | Allypdf',
    description: 'Adjust PDF margins and crop visible areas directly in your browser. 100% private processing with zero data leaving your device.',
    keywords: 'crop PDF private, secure PDF cropper, adjust PDF margins offline',
    canonical: 'https://allypdf.com/crop-pdf'
  },
  // --- CONVERTERS ---
  '/pdf-to-png': {
    title: 'PDF to PNG Locally | Secure Image Extraction | Allypdf',
    description: 'Convert PDF pages to high-quality PNGs directly in your browser. Instant processing and zero server uploads for total privacy.',
    keywords: 'PDF to PNG secure, local PDF to image, private PNG extractor',
    canonical: 'https://allypdf.com/pdf-to-png'
  },
  '/pdf-to-jpg': {
    title: 'PDF to JPG in Browser | 100% Private Converter | Allypdf',
    description: 'Transform PDFs into JPG images locally. Your files are processed on your device, ensuring maximum security and zero upload wait times.',
    keywords: 'PDF to JPG private, local PDF to JPEG, offline PDF to image',
    canonical: 'https://allypdf.com/pdf-to-jpg'
  },
  '/png-to-pdf': {
    title: 'PNG to PDF Locally | Private Image Converter | Allypdf',
    description: 'Combine PNG images into a PDF right in your browser. Fast, 100% secure, and free with absolutely no server uploads.',
    keywords: 'PNG to PDF secure, local image to PDF, convert PNG private',
    canonical: 'https://allypdf.com/png-to-pdf'
  },
  '/jpg-to-pdf': {
    title: 'JPG to PDF Locally | Secure Image Converter | Allypdf',
    description: 'Convert JPG/JPEG images to PDF on your device. Zero server uploads mean instant conversion and complete file privacy.',
    keywords: 'JPG to PDF private, JPEG to PDF local, secure image to PDF',
    canonical: 'https://allypdf.com/jpg-to-pdf'
  },
  '/image-to-pdf': {
    title: 'Image to PDF in Browser | 100% Private | Allypdf',
    description: 'Convert any image format to PDF locally. No server processing guarantees your photos stay strictly on your device.',
    keywords: 'image to PDF secure, photos to PDF local, private image converter',
    canonical: 'https://allypdf.com/image-to-pdf'
  },
  '/html-to-pdf': {
    title: 'HTML to PDF | Secure Browser-Based Converter | Allypdf',
    description: 'Convert web code to PDF instantly in your browser. Fast, strictly private rendering with no external server processing.',
    keywords: 'HTML to PDF secure, local web to PDF, private HTML converter',
    canonical: 'https://allypdf.com/html-to-pdf'
  },
  '/html-to-image': {
    title: 'HTML to Image | Private Local Renderer | Allypdf',
    description: 'Generate screenshots or convert HTML to images directly on your device. 100% secure with zero data sent to external servers.',
    keywords: 'HTML to image private, secure web screenshot, local HTML renderer',
    canonical: 'https://allypdf.com/html-to-image'
  },
  // --- IMAGE TOOLS ---
  '/compress-image': {
    title: 'Compress Image Locally | No Uploads, Secure | Allypdf',
    description: 'Reduce image file size directly in your browser. 100% private compression with zero server uploads. Fast, free, and safe.',
    keywords: 'compress image private, local image optimizer, secure image compression',
    canonical: 'https://allypdf.com/compress-image'
  },
  '/crop-image': {
    title: 'Crop Image in Browser | 100% Private Editor | Allypdf',
    description: 'Trim and crop your photos locally. We never upload your images, ensuring complete privacy and instant editing speed.',
    keywords: 'crop image secure, private photo cropper, local image editor',
    canonical: 'https://allypdf.com/crop-image'
  },
  '/rotate-image': {
    title: 'Rotate Image Locally | Fast & Secure | Allypdf',
    description: 'Flip and rotate your pictures right in your browser. Zero wait times and no server uploads for total peace of mind.',
    keywords: 'rotate image private, secure photo editor, local image rotation',
    canonical: 'https://allypdf.com/rotate-image'
  },
  '/resize-image': {
    title: 'Resize Image in Browser | 100% Private | Allypdf',
    description: 'Change photo dimensions locally. Your images never leave your device, guaranteeing absolute security and instant processing.',
    keywords: 'resize image secure, private photo resizer, local image scaling',
    canonical: 'https://allypdf.com/resize-image'
  },
  '/convert-to-jpg': {
    title: 'Convert to JPG Locally | Secure Image Maker | Allypdf',
    description: 'Convert any image to JPG directly in your browser. Fast, 100% free, and strictly private with zero server uploads.',
    keywords: 'convert to JPG private, local JPEG converter, secure image conversion',
    canonical: 'https://allypdf.com/convert-to-jpg'
  },
  '/convert-to-png': {
    title: 'Convert to PNG Locally | Private Image Maker | Allypdf',
    description: 'Transform images to PNG format securely on your device. No server processing ensures your files remain completely private.',
    keywords: 'convert to PNG secure, local PNG maker, private image tools',
    canonical: 'https://allypdf.com/convert-to-png'
  },
  '/convert-to-webp': {
    title: 'Convert to WebP in Browser | 100% Secure | Allypdf',
    description: 'Optimize your images to WebP locally. Instant, server-free processing guarantees your photos are never uploaded or stored.',
    keywords: 'convert to WebP private, secure WebP optimizer, local image formatting',
    canonical: 'https://allypdf.com/convert-to-webp'
  },
  // --- EXTRACTION TOOLS ---
  '/extract-pdf-images': {
    title: 'Extract PDF Images Locally | Secure & Private | Allypdf',
    description: 'Pull photos from your PDF directly in your browser. Zero server uploads mean your documents and images stay strictly confidential.',
    keywords: 'extract PDF images secure, private PDF photo extractor, local extraction',
    canonical: 'https://allypdf.com/extract-pdf-images'
  },
  '/extract-pdf-text': {
    title: 'Extract PDF Text in Browser | 100% Private | Allypdf',
    description: 'Convert PDF to text locally on your device. We never read or upload your documents, ensuring complete data security.',
    keywords: 'extract PDF text secure, local PDF to TXT, private text extraction',
    canonical: 'https://allypdf.com/extract-pdf-text'
  },
  // --- GENERAL ---
  '/dashboard': {
    title: 'My Dashboard | Manage Local Settings | Allypdf',
    description: 'Access your secure dashboard to manage your entirely browser-based, locally processed PDF and image conversions.',
    keywords: 'dashboard, secure account, private PDF history',
    canonical: 'https://allypdf.com/dashboard',
    robots: 'noindex, follow'
  },
  '/blog': {
    title: 'Allypdf Blog | Privacy, PDFs & Tech Guides',
    description: 'Discover guides on keeping your documents secure, maximizing browser-based tools, and mastering PDF manipulation.',
    keywords: 'privacy blog, secure PDF guides, local processing tips',
    canonical: 'https://allypdf.com/blog'
  },
  '/about': {
    title: 'About Allypdf | Our Mission for 100% Privacy',
    description: 'Learn why Allypdf is committed to building fast, free, and secure document tools that process entirely in your browser.',
    keywords: 'about allypdf, privacy mission, browser based tools',
    canonical: 'https://allypdf.com/about'
  },
  '/contact': {
    title: 'Contact Allypdf | Secure Support',
    description: 'Need assistance with our browser-based tools? Contact the Allypdf support team for help and feature requests.',
    keywords: 'contact allypdf, secure support, tool feedback',
    canonical: 'https://allypdf.com/contact'
  }
};

const SEOLinks = React.memo(() => {
  const allRoutes = [
    '/', '/merge-pdf', '/split-pdf', '/rotate-pdf', '/delete-pages', '/extract-pages',
    '/rearrange', '/protect-pdf', '/unlock-pdf', "/compress-pdf",
    '/pdf-to-png', '/png-to-pdf', '/pdf-to-jpg', '/jpg-to-pdf', '/html-to-pdf',
    '/html-to-image', '/extract-pdf-images', '/extract-pdf-text', '/crop-image',
    '/rotate-image', '/resize-image', '/compress-image', '/crop-pdf', '/image-to-pdf',
    '/convert-to-jpg', '/convert-to-png', '/convert-to-webp',
    '/login', '/signup', '/privacy', '/terms', '/contact', '/about', '/blog'
  ];

  return (
    <div style={{ display: 'none' }} aria-hidden="true">
      {allRoutes.map(route => (
        <a key={route} href={route}>
          {route === '/' ? 'Home' : route.slice(1).replace(/-/g, ' ')}
        </a>
      ))}
    </div>
  );
});

const AppContent = React.memo(function AppContent() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (window.gtag) {
      window.gtag("config", "G-JS2TSSY2P2", {
        page_path: location.pathname,
      });
    }
  }, [location.pathname]);

  const currentPath = location.pathname;
  const isDynamicBlogPost = currentPath.startsWith('/blog/') && currentPath !== '/blog';

  const currentSeo = useMemo(() =>
    seoConfig[currentPath] || seoConfig['/'],
    [currentPath]
  );

  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser && isAuthenticated) {
        startTransition(() => {
          dispatch(fetchCurrentUser());
        });
      }
    };
    initAuth();
  }, [dispatch, isAuthenticated]);

  const usageState = useSelector((state) => state.usage);

  useEffect(() => {
    localStorage.setItem('pdf_usage_data', JSON.stringify(usageState));
  }, [usageState]);

  return (
    <div className="h-auto">
      {!isDynamicBlogPost && <SEOHead {...currentSeo} />}
      <SEOLinks />
      <Navbar />
      <main className="">
        <Suspense fallback={<ProgressiveLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-device" element={<DeviceVerification />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin" element={
              <AdminRoute>
                <AdminPanel />
              </AdminRoute>
            } />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/admin/blog" element={
              <AdminRoute>
                <AdminBlog />
              </AdminRoute>
            } />
            <Route path="/merge-pdf" element={<MergePDF />} />
            <Route path="/split-pdf" element={<SplitPDF />} />
            <Route path="/delete-pages" element={<DeletePages />} />
            <Route path="/extract-pages" element={<ExtractPages />} />
            <Route path="/rearrange" element={<RearrangePages />} />
            <Route path="/protect-pdf" element={<ProtectPDF />} />
            <Route path="/unlock-pdf" element={<UnlockPDF />} />
            <Route path="/compress-pdf" element={<CompressPDF />} />
            <Route path="/pdf-to-png" element={<PDFtoPNG />} />
            <Route path="/png-to-pdf" element={<PNGtoPDF />} />
            <Route path="/pdf-to-jpg" element={<PDFtoJPEG />} />
            <Route path="/jpg-to-pdf" element={<JPEGtoPDF />} />
            <Route path="/compress-image" element={<ImageCompressor />} />
            <Route path="/crop-pdf" element={<CropPdf />} />
            <Route path="/rotate-pdf" element={<RotatePDF />} />
            <Route path="/image-to-pdf" element={<ImagetoPDF />} />
            <Route path="/convert-to-jpg" element={<ConvertToJPEG />} />
            <Route path="/convert-to-png" element={<ConvertToPNG />} />
            <Route path="/convert-to-webp" element={<ConvertToWebP />} />
            <Route path="/crop-image" element={<CropImage />} />
            <Route path="/rotate-image" element={<RotateImage />} />
            <Route path="/resize-image" element={<ResizeImage />} />
            <Route path="/html-to-image" element={<HtmlToImage />} />
            <Route path="/html-to-pdf" element={<HtmlToPdf />} />
            <Route path="/extract-pdf-images" element={<ExtractPDFImages />} />
            <Route path="/extract-pdf-text" element={<ExtractPDFText />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
});

AppContent.displayName = 'AppContent';

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default React.memo(App);
