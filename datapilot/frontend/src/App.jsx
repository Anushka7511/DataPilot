import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/layout/Layout'
import UploadPage from './pages/UploadPage'
import PipelinePage from './pages/PipelinePage'
import ResultsPage from './pages/ResultsPage'
import EDAPage from './pages/EDAPage'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#ffffff',
            color: '#3d3028',
            border: '1px solid #ddd5c8',
            fontSize: '0.875rem',
            boxShadow: '0 4px 12px rgba(61,48,40,0.1)',
          },
          success: { iconTheme: { primary: '#6e7450', secondary: '#f0f1e8' } },
          error:   { iconTheme: { primary: '#a86a48', secondary: '#f5ede8' } },
        }}
      />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<UploadPage />} />
          <Route path="pipeline/:jobId" element={<PipelinePage />} />
          <Route path="results/:jobId" element={<ResultsPage />} />
          <Route path="eda/:datasetId" element={<EDAPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
